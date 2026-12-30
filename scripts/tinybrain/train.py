"""Train a joint English intent and evidence-span classifier on Apple Silicon."""
import argparse
import hashlib
import json
import time
import urllib.request
from pathlib import Path
from functools import lru_cache

import mlx.core as mx
import mlx.nn as nn
import mlx.optimizers as optim
import numpy as np
from examples import MODES, ROLES, TEMPLATES, LABELS, samples, tokens

HERE = Path(__file__).parent
CHECKPOINTS = json.loads((HERE / 'checkpoints.json').read_text())
LIMIT = 48
PREFIX = {'world':'game', 'chat':'chat', 'human':'friend', 'help':'help', 'editor':'design'}
TAGS = dict(go='travel',down='travel',look='look',take='take',place='place',lock='lock',unlock='unlock',ask='ask',
            invite='invite',give='offer',remember='remember',forget='forget',correct='correct',recall='recall',
            request='photo',plan='call',cancel='cancel',quiet='quiet',diagnose='provider',close='close',
            open='open',help='movement',no='none')
def prepare(base, model):
    meta = CHECKPOINTS[model]
    folder = base / meta['repo'].split('/')[-1]
    folder.mkdir(parents=True,exist_ok=True)
    for name, checksum in meta['files'].items():
        path=folder/name
        if not path.exists():
            url=f"https://huggingface.co/{meta['repo']}/resolve/{meta['revision']}/{name}"
            with urllib.request.urlopen(url,timeout=180) as source:
                content=source.read()
            if hashlib.sha256(content).hexdigest()!=checksum: raise ValueError(name)
            path.write_bytes(content)
        if hashlib.sha256(path.read_bytes()).hexdigest()!=checksum: raise ValueError(name)
    return folder

def benchmark():
    out=[]
    for group,mode,text,answer in json.loads((HERE/'benchmark.json').read_text()):
        domain={'pip':'help','human':'human','chat':'chat'}.get(mode,'world')
        label={'open_settings':'settings','open_manual':'manual'}.get(answer,TAGS[answer.split('_')[0]])
        out.append((domain,text,label,answer))
    return out

def tokenizer(vocab):
    @lru_cache(maxsize=16000)
    def pieces(word):
        start=0
        ids=[]
        while start<len(word):
            hit=next(((end,vocab[t]) for end in range(len(word),start,-1)
                      if (t:=('##' if start else '')+word[start:end]) in vocab),None)
            if not hit:return [100]
            start,i=hit
            ids.append(i)
        return ids

    def encode(row):
        domain,text,label,roles=row
        words=tokens(text)
        ids=[101, vocab[PREFIX[domain]],102]
        spans=[0]*3
        for i,w in enumerate(words):
            sub=pieces(w)
            ids.extend(sub)
            spans.extend([roles[i] if isinstance(roles,list) else 0]*len(sub))
        ids.append(102)
        spans.append(0)
        if len(ids)>LIMIT:raise ValueError('Overlong training example '+text)
        return (ids+[0]*LIMIT)[:LIMIT],LABELS.index(label),(spans+[0]*LIMIT)[:LIMIT]
    return encode

def dataset(rows,encode):
    return tuple(np.array(x,dtype=np.int32) for x in zip(*map(encode,rows)))

def predict(p, x, heads, layers, training=False):
    b,n=x.shape
    def norm(h,k):
        return mx.fast.layer_norm(h,p[k+'.weight'],p[k+'.bias'],1e-12)
    def linear(h,k):
        return h @ p[k+'.weight'].T + p[k+'.bias']
    h=norm(p['embeddings.word_embeddings.weight'][x]+p['embeddings.position_embeddings.weight'][:n]
           +p['embeddings.token_type_embeddings.weight'][0],'embeddings.LayerNorm')
    mask=mx.where(x[:,None,None,:]==0,-1e4,0.0)
    dim=h.shape[-1]//heads
    for j in range(layers):
        name=f'encoder.layer.{j}.'
        q,k,v=[linear(h,name+'attention.self.'+t).reshape(b,n,heads,dim).transpose(0,2,1,3)
               for t in ('query','key','value')]
        context=(mx.softmax(q @ k.swapaxes(2,3) * (dim**-.5)+mask,axis=-1) @ v).transpose(0,2,1,3).reshape(b,n,-1)
        h=norm(h+linear(context,name+'attention.output.dense'),name+'attention.output.LayerNorm')
        h=norm(h+linear(nn.gelu(linear(h,name+'intermediate.dense')),name+'output.dense'),name+'output.LayerNorm')
    if training:
        h=h*(mx.random.uniform(shape=h.shape)>=.12)/.88
    return linear(h[:,0],'intent'),linear(h,'slot')

def evaluate(p,data,heads,layers):
    x,y,_=data
    outputs=[]
    for start in range(0,len(x),96):
        logits,spans=predict(p,mx.array(x[start:start+96]),heads,layers)
        outputs.extend(zip(np.array(mx.softmax(logits,axis=-1)),np.array(mx.argmax(spans,axis=-1))))
    return outputs

def score(out, rows, threshold=0.0):
    actual=np.array([LABELS.index(r[2]) for r in rows])
    got=np.array([int(probs.argmax()) if probs.max()>=threshold else 0 for probs,_ in out])
    return dict(right=int(((got==actual)&(actual!=0)).sum()),miss=int(((got==0)&(actual!=0)).sum()),
                wrong=int(((got!=actual)&(actual!=0)&(got!=0)).sum()),false=int(((got!=0)&(actual==0)).sum()),
                abstained=int(((got==0)&(actual==0)).sum()))

def train(args, model):
    path=prepare(args.base,model)
    cfg=json.loads((path/'config.json').read_text())
    h=cfg['hidden_size']
    heads,layers=cfg['num_attention_heads'],cfg['num_hidden_layers']
    vocab={w:i for i,w in enumerate((path/'vocab.txt').read_text().splitlines())}
    encode=tokenizer(vocab)
    test=benchmark()
    withheld={' '.join(tokens(r[1])) for r in test}
    if (HERE/'heldout.json').exists():
        withheld.update(' '.join(tokens(r[1])) for r in json.loads((HERE/'heldout.json').read_text()))
    for name in ('gameplay-dev.json','gameplay-test.json','gameplay-fresh.json'):
        file=HERE/name
        if file.exists(): withheld.update(' '.join(tokens(r[0])) for r in json.loads(file.read_text()))
    rows=[r for r in samples() if r[1] not in withheld]
    print(model,len(rows),'train',len(test),'previous test inputs, no text overlap',flush=True)
    raw=mx.load(str(path/'model.safetensors'))
    params={k.removeprefix('bert.'):v.astype(mx.float32) for k,v in raw.items()
            if k.removeprefix('bert.').startswith(('embeddings.','encoder.layer.')) and not k.endswith('position_ids')}
    params['embeddings.position_embeddings.weight']=params['embeddings.position_embeddings.weight'][:LIMIT]
    embeddings={k:params.pop(k) for k in list(params) if 'embeddings.weight' in k}
    rng=np.random.default_rng(args.seed)
    mx.random.seed(args.seed)
    head={}
    for tag,classes in [('intent',LABELS),('slot',ROLES)]:
        head[tag+'.weight']=mx.random.normal((len(classes),h))*.02
        head[tag+'.bias']=mx.zeros(len(classes))
    opt=optim.AdamW(learning_rate=args.lr or (.00022 if h==128 else .000045),weight_decay=.01)
    head_opt=optim.AdamW(learning_rate=.002,weight_decay=.01)
    def loss(body,out,x,y,slots):
        logits,tag_logits=predict({**embeddings,**body,**out},x,heads,layers,True)
        intent=nn.losses.cross_entropy(logits,y)
        slot=nn.losses.cross_entropy(tag_logits,slots)
        weights=(x!=0)*mx.where(slots!=0,5.,.5)
        return (intent*mx.where(y==0,.56,1.)).mean()+.55*(slot*weights).sum()/weights.sum()
    grad=mx.value_and_grad(loss,argnums=(0,1))
    x,y,z=dataset(rows,encode)
    bench=dataset(test,encode)
    size=args.batch
    save=args.base/(model+'-'+args.run)
    save.mkdir(exist_ok=True)
    (save/'run.json').write_text(json.dumps({**vars(args),'train_count':len(rows),'labels':LABELS,'roles':ROLES,
        'model':model,'config':cfg,'prefix':PREFIX,'limit':LIMIT},default=str,indent=2))
    for epoch in range(args.epochs):
        indices=rng.permutation(len(x))
        started=time.monotonic()
        losses=[]
        for n in range(0,len(x)-size+1,size):
            ids=indices[n:n+size]
            length=24 if not x[ids,24].any() else LIMIT
            value,(gb,gh)=grad(params,head,mx.array(x[ids,:length]),mx.array(y[ids]),mx.array(z[ids,:length]))
            params=opt.apply_gradients(gb,params)
            head=head_opt.apply_gradients(gh,head)
            mx.eval(params,head,opt.state,head_opt.state,value)
            losses.append(value.item())
        p={**embeddings,**params,**head}
        out=evaluate(p,bench,heads,layers)
        print(model,epoch+1,round(time.monotonic()-started,2),'s',round(np.mean(losses),4),score(out,test),score(out,test,.88),flush=True)
        if not np.isfinite(losses[-1]): raise ValueError('Training failed')
        mx.save_safetensors(str(save/f'e{epoch+1}.safetensors'),{k:v for k,v in p.items() if k not in embeddings})
        (save/f'e{epoch+1}.json').write_text(json.dumps([dict(text=r[1],label=r[2],expected=r[3],guess=LABELS[probs.argmax()],
              score=float(probs.max()),roles=[int(v) for v in tags[:len([w for w in seq if w])]])
              for r,seq,(probs,tags) in zip(test,bench[0],out)]))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',type=Path,required=True)
    parser.add_argument('--models',nargs='+',choices=CHECKPOINTS,default=list(CHECKPOINTS))
    parser.add_argument('--epochs',type=int,default=3)
    parser.add_argument('--run',default='auto')
    parser.add_argument('--seed',type=int,default=731)
    parser.add_argument('--batch',type=int,default=96)
    parser.add_argument('--lr',type=float)
    args=parser.parse_args()
    for model in args.models:
        train(args,model)
