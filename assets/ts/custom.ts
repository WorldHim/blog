interface HitokotoResponse {
    hitokoto?: string | null;
    from?: string | null;
    from_who?: string | null;
}

const HITOKOTO_API = 'https://v1.hitokoto.cn/';
const HITOKOTO_TIMEOUT = 8000;

function buildHitokoto(data: HitokotoResponse): HTMLElement | null {
    const text = typeof data.hitokoto === 'string' ? data.hitokoto.trim() : '';
    if (!text) return null;

    const quote = document.createElement('blockquote');
    quote.id = 'hitokoto';
    quote.className = 'hitokoto';

    const content = document.createElement('p');
    content.className = 'hitokoto-text';
    content.textContent = text;
    quote.appendChild(content);

    const fromWho = typeof data.from_who === 'string' ? data.from_who.trim() : '';
    const from = typeof data.from === 'string' ? data.from.trim() : '';
    if (fromWho || from) {
        const source = document.createElement('footer');
        source.className = 'hitokoto-source';
        let attribution = '——';
        if (fromWho) attribution += ` ${fromWho}`;
        if (from) attribution += `《${from}》`;
        source.textContent = attribution;
        quote.appendChild(source);
    }

    return quote;
}

function setupHitokoto(): void {
    const meta = document.querySelector<HTMLElement>('.left-sidebar .site-meta');
    if (!meta || document.getElementById('hitokoto')) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), HITOKOTO_TIMEOUT);

    fetch(HITOKOTO_API, { signal: controller.signal })
        .then((response) => {
            if (!response.ok) throw new Error(`Hitokoto request failed: ${response.status}`);
            return response.json() as Promise<HitokotoResponse>;
        })
        .then((data) => {
            const quote = buildHitokoto(data);
            if (quote) meta.appendChild(quote);
        })
        .catch(() => {
            // 接口不可用时静默跳过，不影响侧栏其余内容
        })
        .finally(() => {
            window.clearTimeout(timeout);
        });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupHitokoto);
} else {
    setupHitokoto();
}
