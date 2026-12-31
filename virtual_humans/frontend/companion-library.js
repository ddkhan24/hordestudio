/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot________________) {
function create(__hordeExtractPorts________________) {
function companionInitials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
}

function companionAvatarStyle(companion) {
    const photo = (0, __hordeExtractPorts________________.cssUrl)(companion.profilePhoto);
    return photo ? `background-image:url('${photo}')` : '';
}

function companionReadinessIssues(companion) {
    const issues = [];
    if (!String(companion?.name || '').trim() || companion.name === 'New Virtual Human') {
        issues.push('give them a real name');
    }
    const age = Number(companion?.age);
    if (!Number.isFinite(age) || age < 18 || age > 120) {
        issues.push('set an explicit adult age from 18 to 120');
    }
    if (![companion?.personality, companion?.backstory, companion?.occupation, companion?.values]
        .some(value => String(value || '').trim().length >= 20)) {
        issues.push('author some identity or inner-life detail');
    }
    return issues;
}

function companionLocationOptions() {
    return [
        ['Karachi, Pakistan', 'Asia/Karachi'], ['Lahore, Pakistan', 'Asia/Karachi'],
        ['Islamabad, Pakistan', 'Asia/Karachi'], ['London, UK', 'Europe/London'],
        ['Manchester, UK', 'Europe/London'], ['Birmingham, UK', 'Europe/London'],
        ['Glasgow, UK', 'Europe/London'], ['Dublin, Ireland', 'Europe/Dublin'],
        ['Paris, France', 'Europe/Paris'], ['Berlin, Germany', 'Europe/Berlin'],
        ['Amsterdam, Netherlands', 'Europe/Amsterdam'], ['Brussels, Belgium', 'Europe/Brussels'],
        ['Madrid, Spain', 'Europe/Madrid'], ['Barcelona, Spain', 'Europe/Madrid'],
        ['Lisbon, Portugal', 'Europe/Lisbon'], ['Rome, Italy', 'Europe/Rome'],
        ['Milan, Italy', 'Europe/Rome'], ['Vienna, Austria', 'Europe/Vienna'],
        ['Prague, Czechia', 'Europe/Prague'], ['Warsaw, Poland', 'Europe/Warsaw'],
        ['Athens, Greece', 'Europe/Athens'], ['Istanbul, Türkiye', 'Europe/Istanbul'],
        ['Kyiv, Ukraine', 'Europe/Kyiv'], ['Dubai, UAE', 'Asia/Dubai'],
        ['Abu Dhabi, UAE', 'Asia/Dubai'], ['Riyadh, Saudi Arabia', 'Asia/Riyadh'],
        ['Jeddah, Saudi Arabia', 'Asia/Riyadh'], ['Doha, Qatar', 'Asia/Qatar'],
        ['Cairo, Egypt', 'Africa/Cairo'], ['Cape Town, South Africa', 'Africa/Johannesburg'],
        ['Johannesburg, South Africa', 'Africa/Johannesburg'], ['Lagos, Nigeria', 'Africa/Lagos'],
        ['Nairobi, Kenya', 'Africa/Nairobi'], ['Delhi, India', 'Asia/Kolkata'],
        ['Mumbai, India', 'Asia/Kolkata'], ['Bengaluru, India', 'Asia/Kolkata'],
        ['Dhaka, Bangladesh', 'Asia/Dhaka'], ['Bangkok, Thailand', 'Asia/Bangkok'],
        ['Singapore', 'Asia/Singapore'], ['Kuala Lumpur, Malaysia', 'Asia/Kuala_Lumpur'],
        ['Jakarta, Indonesia', 'Asia/Jakarta'], ['Manila, Philippines', 'Asia/Manila'],
        ['Hong Kong', 'Asia/Hong_Kong'], ['Shanghai, China', 'Asia/Shanghai'],
        ['Beijing, China', 'Asia/Shanghai'], ['Tokyo, Japan', 'Asia/Tokyo'],
        ['Seoul, South Korea', 'Asia/Seoul'], ['Sydney, Australia', 'Australia/Sydney'],
        ['Melbourne, Australia', 'Australia/Melbourne'], ['Auckland, New Zealand', 'Pacific/Auckland'],
        ['New York, USA', 'America/New_York'], ['Los Angeles, USA', 'America/Los_Angeles'],
        ['Chicago, USA', 'America/Chicago'], ['Denver, USA', 'America/Denver'],
        ['Toronto, Canada', 'America/Toronto'], ['Vancouver, Canada', 'America/Vancouver'],
        ['Mexico City, Mexico', 'America/Mexico_City'], ['São Paulo, Brazil', 'America/Sao_Paulo'],
        ['Buenos Aires, Argentina', 'America/Argentina/Buenos_Aires']
    ].map(([label, timezone]) => ({ label, timezone }));
}

function companionGeocodingUrl(query, count = 40) {
    const params = new URLSearchParams({
        name: String(query || '').trim(),
        count: String(livingClamp(parseInt(count) || 40, 1, 100)),
        language: String(navigator.language || 'en').split('-')[0].toLowerCase(),
        format: 'json'
    });
    return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

async function searchCompanionRealLocations(query, options = {}) {
    const term = String(query || '').trim();
    if (term.length < 2) return [];
    const response = await fetch((0, __hordeExtractPorts________________.companionGeocodingUrl)(term, options.count), {
        signal: options.signal
    });
    if (!response.ok) throw new Error(`Place search failed (${response.status})`);
    const data = await response.json();
    const seen = new Set();
    return (Array.isArray(data?.results) ? data.results : []).map(place => {
        const parts = [place.name, place.admin1, place.admin2, place.country]
            .map(value => String(value || '').trim()).filter((value, index, all) =>
                value && all.findIndex(other => other.toLowerCase() === value.toLowerCase()) === index);
        const label = parts.join(', ');
        const timezone = String(place.timezone || '').trim();
        const coordinates = Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude))
            ? `${Number(place.latitude).toFixed(3)}, ${Number(place.longitude).toFixed(3)}` : '';
        return {
            id: String(place.id || `${label}|${timezone}`),
            label,
            timezone,
            latitude: Number(place.latitude),
            longitude: Number(place.longitude),
            countryCode: String(place.country_code || '').toUpperCase(),
            meta: [timezone, coordinates].filter(Boolean).join(' · ')
        };
    }).filter(place => {
        const key = `${place.label.toLowerCase()}|${place.timezone}`;
        if (!place.label || !place.timezone || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function companionTimeZoneOptions() {
    let zones = [];
    try {
        zones = typeof Intl.supportedValuesOf === 'function'
            ? Intl.supportedValuesOf('timeZone') : [];
    } catch (error) {
        zones = [];
    }
    if (!zones.length) {
        zones = [...new Set((0, __hordeExtractPorts________________.companionLocationOptions)().map(option => option.timezone))];
    }
    return ['UTC', ...zones.filter(zone => zone !== 'UTC')].map(value => {
        const parts = value.split('/');
        const city = (parts[parts.length - 1] || value).replace(/_/g, ' ');
        const region = parts.length > 1 ? parts.slice(0, -1).join(' / ') : 'Universal';
        return { value, label: city, meta: `${region} · ${value}` };
    });
}

function isValidCompanionTimeZone(value) {
    const zone = String(value || '').trim();
    if (!zone) return false;
    try {
        new Intl.DateTimeFormat('en', { timeZone: zone }).format();
        return true;
    } catch (error) {
        return false;
    }
}

function shuffledCompanionClips() {
    const clips = (0, __hordeExtractPorts________________.state).companions
        .filter(companion => companion.lifeProfile?.world?.frame?.mode !== 'private_social'
            || VHWorldEngine.connected(companion))
        .flatMap(companion => (companion.videoJobs || [])
        .filter(job => !job.deletedAt && job.status === 'ready' && (job.assetId || job.bundledSrc || job.outputUrl))
        .map(job => ({ companion, job })));
    for (let index = clips.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [clips[index], clips[swap]] = [clips[swap], clips[index]];
    }
    return clips;
}

let stopClipViewer;
let previousClipFocus;
function closeCompanionDiscoveryClips() {
    const backdrop = document.getElementById('vh-clips-discovery-backdrop');
    stopClipViewer?.();
    stopClipViewer = null;
    backdrop?.classList.add('hidden');
    document.getElementById('vh-clips-discovery-content')?.replaceChildren();
    previousClipFocus?.focus({ preventScroll: true });
    previousClipFocus = null;
}

function bindCompanionDiscoveryClipViewer(root, items) {
    const profile = !!root.querySelector('.companion-clips-feed');
    const feed = root.querySelector('.vh-clips-feed, .companion-clips-feed');
    const cards = [...root.querySelectorAll('.vh-discovery-clip, .companion-clip-card.ready')];
    if (!feed || !cards.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let activeCard;
    let soundOn = false;
    let playing = !reduced;
    const show = index => {
        const next = cards[index];
        if (!next) return;
        activate(next);
        next.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    };
    function unavailable(card) {
        if (signal.aborted || !card.isConnected) return;
        card.classList.remove('is-buffering', 'needs-play');
        card.classList.add('media-unavailable');
        card.querySelector('[data-discovery-sound], [data-clip-sound]').disabled = true;
        const slot = card.querySelector('.vh-discovery-video-slot, [data-clip-video-slot]');
        slot.innerHTML = '<div class="companion-media-error" role="status"><strong>Clip unavailable</strong><span>The video may be missing or offline.</span><button type="button">Try again</button></div>';
        slot.querySelector('button').onclick = () => {
            slot.replaceChildren();
            card.classList.remove('media-unavailable');
            card.querySelector('[data-discovery-sound], [data-clip-sound]').disabled = false;
            playing = true;
            activate(card);
        };
    }
    const play = async (card, video) => {
        if (signal.aborted || activeCard !== card || !video.isConnected || !video.src) return;
        if (!playing || outside || document.hidden) {
            video.pause();
            card.classList.add('needs-play');
            return;
        }
        try { await video.play(); }
        catch (_) { if (!signal.aborted && video.isConnected) card.classList.add('needs-play'); }
    };
    async function load(card) {
        const slot = card.querySelector('.vh-discovery-video-slot, [data-clip-video-slot]');
        if (slot.firstChild) return;
        const job = items[cards.indexOf(card)].job;
        const video = document.createElement('video');
        video.playsInline = true;
        video.muted = true;
        video.loop = !reduced;
        video.preload = 'metadata';
        if (job.poster) video.poster = job.poster;
        slot.append(video);
        card.classList.add('is-buffering');
        video.addEventListener('timeupdate', () => {
            if (!slot.contains(video)) return;
            const time = card.querySelector('[data-clip-time]');
            if (time) time.textContent = Math.floor(video.currentTime / 60) + ':' + String(Math.floor(video.currentTime % 60)).padStart(2, '0');
            card.querySelector('[data-discovery-progress], [data-clip-playback-progress]').style.width =
                (video.duration ? livingClamp(video.currentTime / video.duration * 100, 0, 100) : 0) + '%';
        });
        video.addEventListener('playing', () => {
            if (card !== activeCard || signal.aborted || !playing || document.hidden) return video.pause();
            card.classList.remove('needs-play', 'is-buffering');
        });
        video.addEventListener('waiting', () => card.classList.add('is-buffering'));
        video.addEventListener('canplay', () => card.classList.remove('is-buffering'));
        video.addEventListener('pause', () => {
            if (slot.contains(video)) card.classList.add('needs-play');
        });
        video.addEventListener('error', () => {
            if (slot.contains(video)) unavailable(card);
        }, { once: true });
        try {
            const src = await (0, __hordeExtractPorts________________.companionVideoJobSource)(job);
            if (signal.aborted || !slot.contains(video)) return;
            if (!src) return unavailable(card);
            video.src = src;
            video.muted = !soundOn;
            await play(card, video);
        } catch (_) { if (slot.contains(video)) unavailable(card); }
    }
    function release(video) {
        video.pause();
        video.remove();
        video.removeAttribute('src');
        video.load();
    }
    function activate(card) {
        if (!card || signal.aborted) return;
        if (activeCard !== card) {
            const prior = activeCard;
            if (prior?.contains(document.activeElement)) feed.focus({preventScroll:true});
            const oldVideo = prior?.querySelector('video');
            if (oldVideo) release(oldVideo);
            prior?.classList.remove('is-active');
            if (prior) prior.inert = !profile;
            playing = !reduced;
            outside = false;
            activeCard = card;
            card.inert = false;
            card.classList.add('is-active');
            const position = profile ? root.querySelector('[data-clip-position]') : document.getElementById('vh-clip-position');
            if (position) position.textContent = (cards.indexOf(card) + 1) + ' of ' + cards.length;
        }
        const sound = card.querySelector('[data-discovery-sound], [data-clip-sound]');
        sound.textContent = soundOn ? '🔊' : '🔇';
        sound.setAttribute('aria-label', soundOn ? 'Mute clip' : 'Unmute clip');
        const video = card.querySelector('video');
        if (!video) return load(card);
        video.muted = !soundOn;
        play(card, video);
    }
    const viewport = profile ? root : feed;
    let outside = false;
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
        const visible = entries.find(entry => entry.intersectionRatio >= .6);
        const card = visible?.target.closest('.vh-discovery-clip, .companion-clip-card');
        if (card && (card !== activeCard || outside)) {
            outside = false;
            activate(card);
        } else if (!card && entries.some(e => e.intersectionRatio < .6 && activeCard?.contains(e.target))) {
            outside = true;
            activeCard.querySelector('video')?.pause();
        }
    }, { root: viewport, threshold: [.6] }) : null;
    if (!observer) viewport.addEventListener('scroll', () => {
        const top = viewport.getBoundingClientRect().top;
        const next = cards.find(card => card.getBoundingClientRect().bottom > top + viewport.clientHeight / 2);
        if (next !== activeCard) activate(next);
    }, { signal });
    const dispose = () => {
        controller.abort();
        observer?.disconnect();
        for (const video of feed.querySelectorAll('video')) release(video);
    };
    if (profile) root.disposeClips = dispose;
    else stopClipViewer = dispose;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) activeCard?.querySelector('video')?.pause();
        else if (playing) activate(activeCard);
    }, { signal });
    cards.forEach((card, index) => {
        const item = items[index];
        const timeline = (0, __hordeExtractPorts________________.getActiveCompanionTimeline)(item.companion.id);
        card.inert = !profile;
        // Profile cards include captions and controls beyond the video.
        // Observe the stage so a long caption never prevents playback.
        observer?.observe(profile ? card.querySelector('.companion-clip-stage') : card);
        card.querySelector('[data-discovery-play], [data-clip-toggle-play]').onclick = () => {
            outside = false;
            playing = card.querySelector('video')?.paused ?? true;
            activate(card);
        };
        card.querySelector('[data-discovery-sound], [data-clip-sound]').onclick = () => {
            soundOn = !soundOn;
            const video = card.querySelector('video');
            if (video?.paused) playing = false;
            activate(card);
        };
        card.querySelector('[data-discovery-like], [data-clip-like]')?.addEventListener('click', async event => {
            event.stopPropagation();
            // Projection refreshes replace the job objects. Update the current
            // record only if the same clip is still in this person's life.
            const job = item.companion.videoJobs?.find(j => j.id === item.job.id && !j.deletedAt);
            if (signal.aborted || !job ||
                timeline !== (0, __hordeExtractPorts________________.getActiveCompanionTimeline)(item.companion.id)) return;
            item.job = job;
            item.job.likedByPlayer = !item.job.likedByPlayer;
            const button = event.currentTarget;
            button.classList.toggle('liked', item.job.likedByPlayer);
            button.setAttribute('aria-label', item.job.likedByPlayer ? 'Unlike clip' : 'Like clip');
            button.querySelector('b').textContent = item.job.likedByPlayer ? '♥' : '♡';
            button.querySelector('span').textContent = (0, __hordeExtractPorts________________.companionClipCountLabel)((Number(item.job.likeCount) || 0) + (item.job.likedByPlayer ? 1 : 0));
            button.setAttribute('aria-pressed', String(item.job.likedByPlayer));
            const relationship = item.companion.socialRelationship ||= {};
            relationship.engagement = livingClamp((Number(relationship.engagement) || 0) + (item.job.likedByPlayer ? 1 : -1), 0, 100);
            (0, __hordeExtractPorts________________.recordCompanionSocialInteraction)(item.companion, {
                id: item.job.id, text: item.job.caption || item.job.concept || 'video clip'
            }, item.job.likedByPlayer ? 'liked' : 'unliked');
            // VH2 owns the simulation. Player likes are local to this life
            // and must survive a timeline swap before the next projection.
            if (timeline?.vh2) {
                const local = timeline.runtime?.videoJobs?.find(entry => entry.id === job.id);
                if (local) local.likedByPlayer = job.likedByPlayer;
            } else (0, __hordeExtractPorts________________.persistCompanionRuntime)(item.companion);
            try { await (0, __hordeExtractPorts________________.saveVirtualHumansState)(); }
            catch (_) { (0, __hordeExtractPorts________________.showToast)('Could not save the clip like on this device.', 'error'); }
        });
        card.querySelector('[data-discovery-open-human]')?.addEventListener('click', event => {
            event.stopPropagation();
            (0, __hordeExtractPorts________________.state).activeCompanionId = item.companion.id;
            (0, __hordeExtractPorts________________.saveState)(); (0, __hordeExtractPorts________________.closeCompanionDiscoveryClips)(); (0, __hordeExtractPorts________________.switchView)('companionChat');
        });
        card.querySelector('[data-discovery-prev], [data-clip-prev]').onclick = () => show(index - 1);
        card.querySelector('[data-discovery-next], [data-clip-next]').onclick = () => show(index + 1);
    });
    feed.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            show(cards.indexOf(activeCard) + (event.key === 'ArrowDown' ? 1 : -1));
        } else if (event.key === ' ' && event.target === feed) {
            event.preventDefault();
            activeCard?.querySelector('[data-discovery-play], [data-clip-toggle-play]')?.click();
        }
    });
    activate(cards[0]);
}

function renderCompanionDiscoveryClips() {
    const content = document.getElementById('vh-clips-discovery-content');
    if (!content) return;
    stopClipViewer?.();
    document.getElementById('vh-clip-position').textContent = '';
    const items = (0, __hordeExtractPorts________________.shuffledCompanionClips)();
    if (!items.length) {
        content.innerHTML = '<div class="vh-clips-empty"><span>▶</span><strong>No clips yet</strong><p>Open a conversation and choose Social media → Clips. You can also add a starter clip in Edit human.</p></div>';
        return;
    }
    content.innerHTML = `<div class="vh-clips-feed" tabindex="0" aria-label="Clips from all Virtual Humans">${items.map(({ companion, job }, index) => {
        const avatarStyle = companion.profilePhoto ? `background-image:url(&quot;${(0, __hordeExtractPorts________________.escapeHTML)(companion.profilePhoto)}&quot;)` : '';
        return `<article class="vh-discovery-clip" data-discovery-clip="${(0, __hordeExtractPorts________________.escapeHTML)(companion.id)}:${(0, __hordeExtractPorts________________.escapeHTML)(job.id)}">
            <div class="vh-discovery-video-slot"></div>
            <button type="button" class="vh-discovery-play" data-discovery-play aria-label="Play or pause clip"><span>▶</span></button>
            <div class="companion-clip-shade"></div>
            <div class="vh-discovery-creator"><button type="button" data-discovery-open-human aria-label="Open ${(0, __hordeExtractPorts________________.escapeHTML)(companion.name || 'Virtual Human')}'s chat"><span style="${avatarStyle}">${companion.profilePhoto ? '' : (0, __hordeExtractPorts________________.escapeHTML)((0, __hordeExtractPorts________________.companionInitials)(companion.name))}</span></button><div><strong>${(0, __hordeExtractPorts________________.escapeHTML)(companion.name || 'Virtual Human')}</strong><p>${(0, __hordeExtractPorts________________.escapeHTML)(job.caption || 'A new moment.')}</p><small>♫ original sound</small></div></div>
            <div class="vh-discovery-actions"><button type="button" data-discovery-like aria-pressed="${!!job.likedByPlayer}" class="${job.likedByPlayer ? 'liked' : ''}" aria-label="${job.likedByPlayer ? 'Unlike' : 'Like'} clip"><b>${job.likedByPlayer ? '♥' : '♡'}</b><span>${(0, __hordeExtractPorts________________.escapeHTML)((0, __hordeExtractPorts________________.companionClipCountLabel)((Number(job.likeCount) || 0) + (job.likedByPlayer ? 1 : 0)))}</span></button><button type="button" data-discovery-sound aria-label="Unmute clip">🔇</button></div>
            <div class="vh-discovery-nav"><button type="button" data-discovery-prev ${index === 0 ? 'disabled' : ''} aria-label="Previous clip">⌃</button><button type="button" data-discovery-next ${index === items.length - 1 ? 'disabled' : ''} aria-label="Next clip">⌄</button></div>
            <div class="vh-discovery-progress"><i data-discovery-progress></i></div>
        </article>`;
    }).join('')}</div>`;
    (0, __hordeExtractPorts________________.bindCompanionDiscoveryClipViewer)(content, items);
}

function openCompanionDiscoveryClips() {
    const backdrop = document.getElementById('vh-clips-discovery-backdrop');
    if (!backdrop) return;
    previousClipFocus = document.activeElement;
    backdrop.classList.remove('hidden');
    (0, __hordeExtractPorts________________.renderCompanionDiscoveryClips)();
    (backdrop.querySelector('.vh-clips-feed') || document.getElementById('close-vh-clips-btn')).focus({preventScroll:true});
    backdrop.onkeydown = event => {
        if (event.key !== 'Tab') return;
        const all = [...backdrop.querySelectorAll('button:not(:disabled),[tabindex="0"]')]
            .filter(control => !control.closest('[inert]') && control.getClientRects().length);
        if (event.shiftKey && document.activeElement === all[0]) { event.preventDefault(); all.at(-1)?.focus(); }
        if (!event.shiftKey && document.activeElement === all.at(-1)) { event.preventDefault(); all[0]?.focus(); }
    };
}

function renderCompanionSearchResults(results, items, onSelect, emptyText) {
    if (!results) return;
    results.innerHTML = '';
    if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'vh-search-empty';
        empty.textContent = emptyText;
        results.appendChild(empty);
    } else {
        items.forEach(item => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'searchable-dropdown-item';
            button.setAttribute('role', 'option');
            const label = document.createElement('span');
            label.className = 'model-display-name';
            label.textContent = item.label;
            const meta = document.createElement('span');
            meta.className = 'model-display-id';
            meta.textContent = item.meta || item.value || '';
            button.append(label, meta);
            button.onclick = () => onSelect(item);
            results.appendChild(button);
        });
    }
    results.classList.remove('hidden');
}

function setCompanionSearchOpen(input, results, open) {
    if (!input || !results) return;
    results.classList.toggle('hidden', !open);
    input.setAttribute('aria-expanded', String(open));
}

function companionEffectiveLifeBuilderModel(companion) {
    return String(
        companion?.lifeBuilderModel
        || companion?.model
        || (0, __hordeExtractPorts________________.state).globalSettings.defaultModel
        || ''
    ).trim();
}

function updateCompanionLifeBuilderModelStatus(companion) {
    const status = document.getElementById('cs-life-builder-model-status');
    if (!status) return;
    const dedicated = String(companion?.lifeBuilderModel || '').trim();
    const conversation = String(companion?.model || (0, __hordeExtractPorts________________.state).globalSettings.defaultModel || '').trim();
    const effective = (0, __hordeExtractPorts________________.companionEffectiveLifeBuilderModel)(companion);
    status.textContent = dedicated
        ? `Active Life will use ${effective}. This selection is saved only for this human.`
        : conversation
            ? `Using the conversation model · ${conversation}. Choose another model here without changing chat.`
            : 'No effective model is configured. Choose one here or configure a conversation/global default model.';
    status.classList.toggle('invalid-field-hint', !effective);
}

function updateCompanionTimezoneFieldStatus() {
    const input = document.getElementById('cs-timezone');
    const status = document.getElementById('cs-timezone-status');
    if (!input || !status) return;
    const value = input.value.trim();
    const custom = document.getElementById('cs-custom-location-mode')?.checked === true;
    if (custom) {
        const offset = Number(document.getElementById('cs-timezone-offset')?.value || 0);
        status.textContent = value
            ? `${value} · simulated clock uses ${(0, __hordeExtractPorts________________.formatCompanionUtcOffset)(offset)}`
            : `Enter a fictional timezone name · simulated clock uses ${(0, __hordeExtractPorts________________.formatCompanionUtcOffset)(offset)}`;
        status.classList.remove('invalid-field-hint');
        return;
    }
    const valid = (0, __hordeExtractPorts________________.isValidCompanionTimeZone)(value);
    status.textContent = !value
        ? 'Choose a timezone so their clock, sleep and routines use the correct local time.'
        : valid
            ? `Valid timezone · current local time ${new Date().toLocaleTimeString([], { timeZone: value, hour: 'numeric', minute: '2-digit' })}`
            : 'Unknown timezone. Search and select a listed IANA timezone, or correct the custom value.';
    status.classList.toggle('invalid-field-hint', !!value && !valid);
}

function setupCompanionSearchableFields() {
    const locationInput = document.getElementById('cs-location-label');
    const locationResults = document.getElementById('cs-location-results');
    const locationStatus = document.getElementById('cs-location-status');
    const timezoneInput = document.getElementById('cs-timezone');
    const timezoneResults = document.getElementById('cs-timezone-results');
    const customLocationMode = document.getElementById('cs-custom-location-mode');
    const customOffsetWrap = document.getElementById('cs-custom-timezone-offset-wrap');
    const customOffset = document.getElementById('cs-timezone-offset');
    const attribution = document.getElementById('cs-location-attribution');
    const lifeBuilderInput = document.getElementById('cs-life-builder-model');
    const lifeBuilderResults = document.getElementById('cs-life-builder-model-results');
    const timezones = (0, __hordeExtractPorts________________.companionTimeZoneOptions)();
    let locationTimer = null;
    let locationController = null;

    if (customOffset) {
        customOffset.innerHTML = '';
        for (let minutes = -720; minutes <= 840; minutes += 15) {
            const option = document.createElement('option');
            option.value = String(minutes);
            option.textContent = (0, __hordeExtractPorts________________.formatCompanionUtcOffset)(minutes);
            customOffset.appendChild(option);
        }
    }

    const applyLocationModeUI = () => {
        const custom = customLocationMode?.checked === true;
        locationInput.placeholder = custom
            ? 'Enter a fictional or custom place…'
            : 'Search worldwide places or postal codes…';
        timezoneInput.placeholder = custom
            ? 'Enter a fictional timezone name…'
            : 'Search city, region or IANA timezone…';
        customOffsetWrap?.classList.toggle('hidden', !custom);
        attribution?.classList.toggle('hidden', custom);
        if (locationStatus) {
            locationStatus.textContent = custom
                ? 'Custom mode: enter any invented place. No online lookup is performed.'
                : 'Search the worldwide place database by city, town, village, district, or postal code.';
        }
        if (custom) {
            locationController?.abort();
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(locationInput, locationResults, false);
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(timezoneInput, timezoneResults, false);
        }
        (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
    };
    const showLocationMatches = matches => {
        (0, __hordeExtractPorts________________.renderCompanionSearchResults)(locationResults, matches, option => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            locationInput.value = option.label;
            timezoneInput.value = option.timezone;
            if (companion) {
                companion.locationLabel = option.label;
                companion.timezone = option.timezone;
                companion.locationMode = 'real';
                companion.locationLatitude = Number.isFinite(option.latitude) ? option.latitude : null;
                companion.locationLongitude = Number.isFinite(option.longitude) ? option.longitude : null;
                companion.locationCountryCode = option.countryCode || '';
            }
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(locationInput, locationResults, false);
            if (locationStatus) locationStatus.textContent =
                `Selected real location · ${option.meta || option.timezone}`;
            (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
        }, 'No worldwide place matches. Check the spelling or enable fictional/custom location.');
        locationInput.setAttribute('aria-expanded', 'true');
    };
    const searchLocations = async () => {
        if (customLocationMode?.checked) return;
        const query = String(locationInput?.value || '').trim();
        if (query.length < 2) {
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(locationInput, locationResults, false);
            if (locationStatus) locationStatus.textContent =
                'Type at least 2 characters. Three or more enables fuzzy worldwide matching.';
            return;
        }
        locationController?.abort();
        locationController = new AbortController();
        if (locationStatus) locationStatus.textContent = 'Searching worldwide places…';
        try {
            const matches = await (0, __hordeExtractPorts________________.searchCompanionRealLocations)(query, {
                count: 50, signal: locationController.signal
            });
            if (query !== locationInput.value.trim() || customLocationMode?.checked) return;
            showLocationMatches(matches);
            if (locationStatus) locationStatus.textContent = matches.length
                ? `${matches.length} worldwide result${matches.length === 1 ? '' : 's'} · select one to set its timezone automatically.`
                : 'No worldwide place matched. Check the spelling or enable fictional/custom location.';
        } catch (error) {
            if (error.name === 'AbortError' || query !== locationInput.value.trim() || customLocationMode?.checked) return;
            console.warn('Worldwide place search failed:', error);
            const fallback = (0, __hordeExtractPorts________________.companionLocationOptions)().filter(option =>
                `${option.label} ${option.timezone}`.toLowerCase().includes(query.toLowerCase())).map(option => ({
                    ...option, meta: `${option.timezone} · offline fallback`
                })).slice(0, 20);
            showLocationMatches(fallback);
            if (locationStatus) locationStatus.textContent = fallback.length
                ? 'Worldwide search is unavailable; showing a small offline fallback list.'
                : 'Worldwide place search is unavailable. Check your connection or use fictional/custom mode.';
        }
    };
    const scheduleLocationSearch = () => {
        clearTimeout(locationTimer);
        locationController?.abort();
        locationTimer = setTimeout(searchLocations, 320);
    };
    const renderTimezones = () => {
        if (customLocationMode?.checked) {
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(timezoneInput, timezoneResults, false);
            return;
        }
        const query = String(timezoneInput?.value || '').trim().toLowerCase().replace(/\s+/g, '_');
        const matches = timezones.filter(option =>
            !query || `${option.label} ${option.meta} ${option.value}`.toLowerCase().replace(/\s+/g, '_').includes(query))
            .slice(0, 60);
        (0, __hordeExtractPorts________________.renderCompanionSearchResults)(timezoneResults, matches, option => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            timezoneInput.value = option.value;
            if (companion) companion.timezone = option.value;
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(timezoneInput, timezoneResults, false);
            (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
        }, 'No timezone matches. Try a city, region, or exact IANA name.');
        timezoneInput.setAttribute('aria-expanded', 'true');
    };
    const renderLifeBuilderModels = async () => {
        if (!lifeBuilderInput || !lifeBuilderResults) return;
        const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId),provider=(0, __hordeExtractPorts________________.companionTextProviderId)(companion);
        if (!(0, __hordeExtractPorts________________.companionTextModelCatalog).length||(0, __hordeExtractPorts________________.companionTextModelCatalogProvider)!==provider) {
            try {
                __hordeExtractPorts________________.companionTextModelCatalog = (0, __hordeExtractPorts________________.rankCompanionTextModels)(
                    await (0, __hordeExtractPorts________________.getCompanionOutputModels)('text', false, provider));__hordeExtractPorts________________.companionTextModelCatalogProvider=provider;
            }
            catch (error) { console.warn('Could not load Active Life model suggestions:', error); }
        }
        const query = lifeBuilderInput.value.trim().toLowerCase();
        const conversationModel = String(companion?.model || (0, __hordeExtractPorts________________.state).globalSettings.defaultModel || '').trim();
        const options = [{
            value: '',
            label: 'Use conversation model',
            meta: conversationModel || 'No conversation or global model configured'
        }, ...(0, __hordeExtractPorts________________.companionTextModelCatalog).map(model => ({
            value: model.id,
            label: model.name,
            meta: `${model.id}${model.supportsJSON ? ' · structured output' : ''}`
        }))].filter(option =>
            !query || `${option.label} ${option.meta}`.toLowerCase().includes(query)
        ).slice(0, 60);
        (0, __hordeExtractPorts________________.renderCompanionSearchResults)(lifeBuilderResults, options, option => {
            lifeBuilderInput.value = option.value;
            if (companion) companion.lifeBuilderModel = option.value;
            (0, __hordeExtractPorts________________.setCompanionSearchOpen)(lifeBuilderInput, lifeBuilderResults, false);
            (0, __hordeExtractPorts________________.updateCompanionLifeBuilderModelStatus)(companion);
        }, 'No text model matches. You can still enter an exact custom model ID.');
        lifeBuilderInput.setAttribute('aria-expanded', 'true');
        (0, __hordeExtractPorts________________.updateCompanionLifeBuilderModelStatus)(companion);
    };

    if (locationInput && locationResults) {
        locationInput.onfocus = scheduleLocationSearch;
        locationInput.addEventListener('input', () => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            if (companion && companion.locationMode !== 'custom') {
                companion.locationLatitude = null;
                companion.locationLongitude = null;
                companion.locationCountryCode = '';
            }
            scheduleLocationSearch();
        });
        locationInput.addEventListener('keydown', event => {
            if (event.key === 'Escape') (0, __hordeExtractPorts________________.setCompanionSearchOpen)(locationInput, locationResults, false);
        });
    }
    if (timezoneInput && timezoneResults) {
        timezoneInput.onfocus = renderTimezones;
        timezoneInput.addEventListener('input', () => {
            renderTimezones();
            (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
        });
        timezoneInput.addEventListener('keydown', event => {
            if (event.key === 'Escape') (0, __hordeExtractPorts________________.setCompanionSearchOpen)(timezoneInput, timezoneResults, false);
        });
    }
    if (lifeBuilderInput && lifeBuilderResults) {
        lifeBuilderInput.onfocus = renderLifeBuilderModels;
        lifeBuilderInput.addEventListener('input', () => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            if (companion) companion.lifeBuilderModel = lifeBuilderInput.value.trim();
            renderLifeBuilderModels();
        });
        lifeBuilderInput.addEventListener('keydown', event => {
            if (event.key === 'Escape') (0, __hordeExtractPorts________________.setCompanionSearchOpen)(lifeBuilderInput, lifeBuilderResults, false);
        });
    }
    if (customLocationMode) {
        customLocationMode.onchange = () => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            if (companion) {
                companion.locationMode = customLocationMode.checked ? 'custom' : 'real';
                if (customLocationMode.checked) {
                    companion.locationLatitude = null;
                    companion.locationLongitude = null;
                    companion.locationCountryCode = '';
                }
            }
            applyLocationModeUI();
        };
    }
    if (customOffset) {
        customOffset.onchange = () => {
            const companion = (0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId);
            if (companion) companion.timezoneOffsetMinutes =
                livingClamp(parseInt(customOffset.value) || 0, -720, 840);
            (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
        };
    }
    document.addEventListener('click', event => {
        [
            [locationInput, locationResults],
            [timezoneInput, timezoneResults],
            [lifeBuilderInput, lifeBuilderResults]
        ].forEach(([input, results]) => {
            if (input && results && !input.contains(event.target) && !results.contains(event.target)) {
                (0, __hordeExtractPorts________________.setCompanionSearchOpen)(input, results, false);
            }
        });
    });
    applyLocationModeUI();
    (0, __hordeExtractPorts________________.updateCompanionTimezoneFieldStatus)();
    (0, __hordeExtractPorts________________.updateCompanionLifeBuilderModelStatus)((0, __hordeExtractPorts________________.getCompanion)((0, __hordeExtractPorts________________.state).editingCompanionId));
}

function renderCompanionsGrid() {
    if(!bundledHumanInstallTask)void installBundledHumans().catch(error=>(0, __hordeExtractPorts________________.showToast)(error.message,'error'));
    const grid = document.getElementById('companions-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const query = String(document.getElementById('vh-search')?.value || '').trim().toLowerCase();
    const now = Date.now();
    const availableCount = (0, __hordeExtractPorts________________.state).companions.filter(companion =>
        companionLifeState(companion, now).availability === 'available').length;
    const totalEl = document.getElementById('vh-total-count');
    const totalUnitEl = document.getElementById('vh-human-unit');
    const availableEl = document.getElementById('vh-available-count');
    if (totalEl) totalEl.textContent = (0, __hordeExtractPorts________________.state).companions.length;
    if (totalUnitEl) totalUnitEl.textContent = (0, __hordeExtractPorts________________.state).companions.length === 1 ? 'human' : 'humans';
    if (availableEl) availableEl.textContent = availableCount;

    const companions = (0, __hordeExtractPorts________________.state).companions.filter(companion => {
        if (!query) return true;
        return [companion.name, companion.occupation, companion.personality, companion.socialWorld]
            .some(value => String(value || '').toLowerCase().includes(query));
    });
    if (!companions.length) {
        grid.innerHTML = query
            ? `<div class="vh-empty"><strong>No matching virtual humans</strong><span>Try a name, occupation, personality trait or social detail.</span></div>`
            : `<div class="vh-empty"><strong>Your human library is empty</strong><span>Create a human, then author each system directly or use AI on only the page or fields you choose.</span></div>`;
        return;
    }
    companions.forEach(companion => {
        const thread = (0, __hordeExtractPorts________________.getCompanionThread)(companion.id);
        const timeline = (0, __hordeExtractPorts________________.getActiveCompanionTimeline)(companion.id);
        const unreadCount = thread.filter(message =>
            message.role === 'companion' && message.timestamp > (timeline?.lastViewedAt || 0)).length;
        const last = thread[thread.length - 1];
        const life = companionLifeState(companion, now);
        const unanswered = (0, __hordeExtractPorts________________.companionUnansweredState)(thread, now);
        const readinessIssues = timeline?.vh2 ? [] : (0, __hordeExtractPorts________________.companionReadinessIssues)(companion);
        const vh2Issues = typeof vh2ReadinessIssues === 'function' && timeline?.vh2
            ? vh2ReadinessIssues(timeline.vh2)
            : [];
        const card = document.createElement('article');
        card.className = `vh-card${readinessIssues.length ? ' is-draft' : ''}`;
        const meta = [companion.age ? `${companion.age}` : '', companion.pronouns].filter(Boolean).join(' · ');
        const role = companion.occupation || companion.personality || 'A persistent virtual human with a life beyond the conversation.';
        const context = [
            companion.mood?.label ? 'Feeling ' + companion.mood.label.toLowerCase() : '',
            unanswered.shouldAcknowledgeSilence ? 'Waiting for your reply' : '',
            unreadCount ? `${unreadCount} unread` : ''
        ].filter(Boolean).join(' · ');
        const lastText = last
            ? `${last.role === 'user' ? 'You: ' : ''}${last.type === 'photo' ? '📷 Photo' : last.type === 'voice' ? '🎙 Voice note' : last.text}`
            : 'No conversation yet';
        const availability = timeline?.vh2 ? (timeline.vh2.running ? 'Life running' : 'Life paused') : readinessIssues.length ? 'Draft' : life.availability;
        const statusControl = timeline?.vh2
            ? `<button class="vh-status ${timeline.vh2.running ? 'available' : 'paused'}" type="button" data-vh-life aria-label="Open life status for ${(0, __hordeExtractPorts________________.escapeHTML)(companion.name || 'this human')}; currently ${(0, __hordeExtractPorts________________.escapeHTML)(availability)}">${(0, __hordeExtractPorts________________.escapeHTML)(availability)}</button>`
            : `<span class="vh-status ${readinessIssues.length ? 'draft' : (0, __hordeExtractPorts________________.escapeHTML)(life.availability)}">${(0, __hordeExtractPorts________________.escapeHTML)(availability)}</span>`;
        const lifeNotice = vh2Issues.length
            ? (vh2Issues.length === 1 ? vh2Issues[0] : `${vh2Issues.length} life items need attention`)
            : '';
        card.innerHTML = `
            <div class="vh-card-head">
                <div class="vh-card-avatar" style="${(0, __hordeExtractPorts________________.companionAvatarStyle)(companion)}">
                    ${companion.profilePhoto ? '' : (0, __hordeExtractPorts________________.escapeHTML)((0, __hordeExtractPorts________________.companionInitials)(companion.name))}
                </div>
                <div class="vh-card-identity">
                    <div class="vh-card-name">${(0, __hordeExtractPorts________________.escapeHTML)(companion.name || 'Unnamed')}</div>
                    <div class="vh-card-meta">${(0, __hordeExtractPorts________________.escapeHTML)(meta || 'Identity details not set')}</div>
                </div>
                ${statusControl}
            </div>
            <div class="vh-card-role">${(0, __hordeExtractPorts________________.escapeHTML)(role)}</div>
            <div class="vh-card-context">${(0, __hordeExtractPorts________________.escapeHTML)(context)}</div>
            <div class="vh-card-last">${(0, __hordeExtractPorts________________.escapeHTML)(lastText.slice(0, 120))}</div>
            ${lifeNotice ? `<button class="vh-card-notice" type="button" data-vh-life-notice title="${(0, __hordeExtractPorts________________.escapeHTML)(vh2Issues.join(' · '))}"><span>${(0, __hordeExtractPorts________________.escapeHTML)(lifeNotice)}</span><strong>Review</strong></button>` : ''}
            <div class="vh-card-actions">
                <button class="btn btn-primary" type="button" data-vh-chat>${readinessIssues.length ? 'Continue setup' : (unreadCount ? `Open human · ${unreadCount} new` : 'Open human')}</button>
                ${readinessIssues.length ? '' : '<button class="btn btn-ghost" type="button" data-vh-edit>Edit human</button>'}
                <details class="vh-card-menu">
                    <summary aria-label="More actions" title="More actions">•••</summary>
                    <div class="vh-card-menu-popover" role="menu">
                        ${timeline?.vh2 ? '<button type="button" role="menuitem" data-vh-image-activity>Image activity</button>' : ''}
                        <button type="button" role="menuitem" data-vh-export>Export human</button>
                        <button type="button" role="menuitem" class="vh-card-delete" data-vh-delete>Delete human</button>
                    </div>
                </details>
            </div>`;
        card.querySelector('[data-vh-chat]').onclick = () => {
            const issues = (0, __hordeExtractPorts________________.getActiveCompanionTimeline)(companion.id)?.vh2 ? [] : (0, __hordeExtractPorts________________.companionReadinessIssues)(companion);
            if (issues.length) {
                (0, __hordeExtractPorts________________.openCompanionStudio)(companion.id);
                (0, __hordeExtractPorts________________.switchView)('companionStudio');
                (0, __hordeExtractPorts________________.activateCompanionStudioTab)('cs-overview');
                return;
            }
            (0, __hordeExtractPorts________________.state).activeCompanionId = companion.id;
            void (0, __hordeExtractPorts________________.saveVirtualHumansState)();
            (0, __hordeExtractPorts________________.switchView)('companionChat');
        };
        card.querySelector('[data-vh-edit]')?.addEventListener('click', () => {
            (0, __hordeExtractPorts________________.openCompanionStudio)(companion.id);
            (0, __hordeExtractPorts________________.switchView)('companionStudio');
            (0, __hordeExtractPorts________________.activateCompanionStudioTab)('cs-overview');
        });
        card.querySelector('[data-vh-life]')?.addEventListener('click', () => vhOpenLifeStatus(companion));
        card.querySelector('[data-vh-life-notice]')?.addEventListener('click', () => vhOpenLifeStatus(companion));
        card.querySelector('[data-vh-image-activity]')?.addEventListener('click', event => {
            event.currentTarget.closest('details').open = false;
            vh2OpenImageActivity(companion, timeline);
        });
        card.querySelector('[data-vh-delete]').onclick = async () => {
            const label = companion.name && companion.name !== 'New Virtual Human' ? companion.name : 'this unnamed human';
            if (!confirm(`Delete ${label}? This removes the character, conversations, and saved timelines from this library. This cannot be undone.`)) return;
            (0, __hordeExtractPorts________________.deleteCompanion)(companion.id);
            await (0, __hordeExtractPorts________________.saveState)();
            (0, __hordeExtractPorts________________.renderCompanionsGrid)();
            (0, __hordeExtractPorts________________.showToast)('Virtual human deleted', 'success');
        };
        card.querySelector('[data-vh-export]').onclick = event => {
            event.currentTarget.closest('details').open = false;
            (0, __hordeExtractPorts________________.exportCompanionArchive)(companion.id);
        };
        grid.appendChild(card);
    });
}
return { companionInitials, companionAvatarStyle, companionReadinessIssues, companionLocationOptions, companionGeocodingUrl, searchCompanionRealLocations, companionTimeZoneOptions, isValidCompanionTimeZone, shuffledCompanionClips, closeCompanionDiscoveryClips, bindCompanionDiscoveryClipViewer, renderCompanionDiscoveryClips, openCompanionDiscoveryClips, renderCompanionSearchResults, setCompanionSearchOpen, companionEffectiveLifeBuilderModel, updateCompanionLifeBuilderModelStatus, updateCompanionTimezoneFieldStatus, setupCompanionSearchableFields, renderCompanionsGrid };
}
__hordeExtractRoot________________.HordeCompanionLibrary = { create };
})(globalThis);
