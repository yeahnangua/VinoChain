const API = {
    async request(endpoint, method = 'GET', data = null) {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' },
        };
        if (data) options.body = JSON.stringify(data);
        const response = await fetch(endpoint, options);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Request failed');
        return result;
    },

    getChain: () => API.request('/api/chain'),
    mineBlock: () => API.request('/api/blocks/mine', 'POST'),
    getPending: () => API.request('/api/transactions/pending'),

    getAllNFTs: () => API.request('/api/nfts'),
    getNFT: (id) => API.request(`/api/nfts/${id}`),
    mintNFT: (data) => API.request('/api/nfts', 'POST', data),
    transferNFT: (id, to) => API.request(`/api/nfts/${id}/transfer`, 'POST', { to }),

    logSensor: (token_id, temperature, location) => API.request('/api/sensors/log', 'POST', { token_id, temperature, location }),
    getSensorHistory: (id) => API.request(`/api/sensors/${id}`),

    verify: (id) => API.request(`/api/verify/${id}`),
};

const UI = {
    toast: (message, type = 'info') => {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    },
    formatDate: (ts) => ts ? new Date(ts * 1000).toLocaleString() : 'N/A',
    shortHash: (hash) => hash ? `${hash.substring(0, 12)}...` : '',
    setLoading: (btn, isLoading, text = 'Processing...') => {
        if (isLoading) {
            btn.dataset.originalText = btn.textContent;
            btn.textContent = text;
            btn.disabled = true;
        } else {
            btn.textContent = btn.dataset.originalText || 'Submit';
            btn.disabled = false;
        }
    },
    escapeHtml: (text) => {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
