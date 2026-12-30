"""Produce the browser bundle. Output is little-endian, row-int8 for all matrices."""
import argparse
import hashlib
import json
import struct
from pathlib import Path
import mlx.core as mx
import numpy as np
from train import prepare, CHECKPOINTS, TEMPLATES, LABELS, ROLES, PREFIX, LIMIT

def export(base, model, run, epoch, output):
    path = prepare(base, model)
    folder = base / (model + '-' + run)
    meta = json.loads((folder / 'run.json').read_text())
    assert meta['labels'] == LABELS and meta['roles'] == ROLES and meta['limit'] == LIMIT
    cfg = meta['config']
    assert cfg['hidden_act'] == 'gelu' and cfg['layer_norm_eps'] == 1e-12
    tensors = mx.load(str(folder / f'e{epoch}.safetensors'))
    for key, value in mx.load(str(path / 'model.safetensors')).items():
        name = key.removeprefix('bert.')
        if name.startswith('embeddings.') and name.endswith('embeddings.weight'):
            tensors[name] = value[:LIMIT] if 'position' in name else value
    header = dict(version=1, model=model, labels=LABELS, roles=ROLES, prefix=PREFIX, limit=LIMIT,
                  modes={k:list(v) for k,v in TEMPLATES.items()}, heads=cfg['num_attention_heads'],
                  layers=cfg['num_hidden_layers'], width=cfg['hidden_size'],
                  vocab=(path/'vocab.txt').read_text().splitlines(), tensors={})
    data = bytearray()
    for name, value in sorted(tensors.items()):
        x = np.array(value.astype(mx.float32))
        assert np.isfinite(x).all()
        header['tensors'][name] = [len(data), *x.shape]
        if x.ndim == 1:
            data.extend(x.astype('<f4').tobytes())
        else:
            assert x.ndim == 2 and x.shape[1] % 4 == 0
            scale = np.maximum(abs(x).max(1, keepdims=True), 1e-10) / 127
            data.extend(scale.astype('<f4').tobytes())
            data.extend(np.rint(x / scale).astype('i1').tobytes())
    encoded = json.dumps(header, ensure_ascii=False, separators=(',',':')).encode()
    encoded += b' ' * (-len(encoded) % 4)
    blob = struct.pack('<I', len(encoded)) + encoded + data
    output.write_bytes(blob)
    print(model, sum(x.size for x in tensors.values()), 'parameters,', len(blob), 'bytes', hashlib.sha256(blob).hexdigest())

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True, type=Path)
    parser.add_argument('--model', default='mini6', choices=CHECKPOINTS)
    parser.add_argument('--run', default='auto')
    parser.add_argument('--epoch', type=int, default=1)
    parser.add_argument('output', type=Path)
    export(**vars(parser.parse_args()))
