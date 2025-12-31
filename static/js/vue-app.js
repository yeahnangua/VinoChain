const { createApp, ref, reactive, computed, watch, onMounted } = Vue;

createApp({
    setup() {
        const currentView = ref('home');
        const loading = ref(false);
        const toasts = ref([]);
        const chain = ref([]);
        const nfts = ref([]);

        const verifyId = ref('');
        const verifyResult = ref(null);
        const mintData = reactive({ producer: '', vintage: '', grape: '', batch: '', owner: '' });
        const logisticsData = reactive({ token_id: '', temperature: '', location: '' });
        const transferData = reactive({ token_id: '', to: '' });

        const selectedBlockIndex = ref(null);
        const selectedBlock = computed(() => selectedBlockIndex.value !== null ? chain.value[selectedBlockIndex.value] : null);

        const tamperBlockIndex = ref(null);
        const tamperBlock = ref(null);
        const originalHash = ref('');
        const tamperedHash = ref('');
        const nextBlockPrevHash = ref('');
        const chainBroken = ref(false);
        const isInitialLoad = ref(true);
        const chainValidation = ref(null);

        const showToast = (msg, type = 'info') => {
            const id = Date.now();
            toasts.value.push({ id, msg, type });
            setTimeout(() => toasts.value = toasts.value.filter(t => t.id !== id), 4000);
        };

        const api = async (endpoint, method = 'GET', body = null) => {
            loading.value = true;
            try {
                const opts = { method, headers: { 'Content-Type': 'application/json' } };
                if (body) opts.body = JSON.stringify(body);
                const res = await fetch(endpoint, opts);
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Request failed');
                return data;
            } catch (err) {
                showToast(err.message, 'error');
                throw err;
            } finally {
                loading.value = false;
            }
        };

        const formatDate = (ts) => ts ? new Date(ts * 1000).toLocaleString('zh-CN') : 'N/A';
        const shortHash = (h) => h ? h.substring(0, 12) : '';

        const loadChain = async () => {
            try {
                const data = await api('/api/chain');
                chain.value = data.chain;
            } catch (e) {}
        };

        const loadNFTs = async () => {
            try {
                const data = await api('/api/nfts');
                nfts.value = data.nfts || [];
            } catch (e) {}
        };

        const mintNFT = async () => {
            if (!mintData.producer || !mintData.vintage || !mintData.grape || !mintData.batch || !mintData.owner) {
                showToast('请填写所有字段', 'error');
                return;
            }
            try {
                const result = await api('/api/nfts', 'POST', mintData);
                showToast('NFT 创建成功！通证编号: ' + result.token_id, 'success');
                Object.keys(mintData).forEach(k => mintData[k] = '');
            } catch (e) {}
        };

        const logSensor = async () => {
            if (!logisticsData.token_id || !logisticsData.temperature || !logisticsData.location) {
                showToast('请填写所有字段', 'error');
                return;
            }
            try {
                await api('/api/sensors/log', 'POST', logisticsData);
                showToast('传感器数据已提交', 'success');
                Object.keys(logisticsData).forEach(k => logisticsData[k] = '');
            } catch (e) {}
        };

        const transferNFT = async () => {
            if (!transferData.token_id || !transferData.to) {
                showToast('请填写所有字段', 'error');
                return;
            }
            try {
                await api('/api/nfts/' + transferData.token_id + '/transfer', 'POST', { to: transferData.to });
                showToast('转让交易已提交', 'success');
                transferData.token_id = '';
                transferData.to = '';
            } catch (e) {}
        };

        const mineBlock = async () => {
            try {
                const result = await api('/api/blocks/mine', 'POST');
                showToast('区块 #' + result.block.index + ' 挖矿成功！', 'success');
                await loadChain();
                await loadNFTs();
            } catch (e) {}
        };

        const selectBlock = (idx) => {
            selectedBlockIndex.value = idx;
        };

        const switchToExplorer = async () => {
            currentView.value = 'explorer';
            await loadChain();
        };

        const loadTamperBlock = () => {
            if (tamperBlockIndex.value === null || tamperBlockIndex.value === '') return;
            const idx = parseInt(tamperBlockIndex.value);
            if (idx < 0 || idx >= chain.value.length) {
                showToast('无效的区块索引', 'error');
                return;
            }
            const block = chain.value[idx];
            isInitialLoad.value = true;
            tamperBlock.value = JSON.parse(JSON.stringify(block));
            originalHash.value = block.hash;
            tamperedHash.value = block.hash;
            if (idx + 1 < chain.value.length) {
                nextBlockPrevHash.value = chain.value[idx + 1].prev_hash;
                // Check if chain is already broken (block hash != next block's prev_hash)
                chainBroken.value = block.hash !== chain.value[idx + 1].prev_hash;
                console.log('loadTamperBlock: block.hash=', block.hash);
                console.log('loadTamperBlock: nextBlock.prev_hash=', chain.value[idx + 1].prev_hash);
                console.log('loadTamperBlock: chainBroken=', chainBroken.value);
            } else {
                nextBlockPrevHash.value = '';
                chainBroken.value = false;
            }
            setTimeout(() => { isInitialLoad.value = false; }, 100);
        };

        const stableStringify = (obj) => {
            if (obj === null || typeof obj !== 'object') {
                return JSON.stringify(obj);
            }
            if (Array.isArray(obj)) {
                return '[' + obj.map(stableStringify).join(',') + ']';
            }
            const keys = Object.keys(obj).sort();
            return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
        };

        const sha256 = async (str) => {
            if (!crypto || !crypto.subtle) {
                showToast('浏览器不支持 Web Crypto API', 'error');
                return '';
            }
            const buf = new TextEncoder().encode(str);
            const hashBuf = await crypto.subtle.digest('SHA-256', buf);
            return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
        };

        const normalizeValue = (val) => {
            if (typeof val === 'string' && val !== '' && !isNaN(val)) {
                return val.includes('.') ? parseFloat(val) : parseInt(val, 10);
            }
            return val;
        };

        const normalizeTransactions = (transactions) => {
            return transactions.map(tx => {
                const normalized = { ...tx };
                if (tx.payload && typeof tx.payload === 'object') {
                    normalized.payload = {};
                    for (const [key, val] of Object.entries(tx.payload)) {
                        normalized.payload[key] = normalizeValue(val);
                    }
                }
                return normalized;
            });
        };

        const checkTampered = async () => {
            if (!tamperBlock.value) return;
            const block = tamperBlock.value;

            try {
                const res = await fetch('/api/chain/tamper', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        block_index: block.index,
                        transactions: normalizeTransactions(block.transactions)
                    })
                });
                const data = await res.json();
                console.log('checkTampered response:', data);
                console.log('originalHash:', originalHash.value);
                console.log('tamperedHash:', data.tampered_hash);
                console.log('chain_broken from backend:', data.chain_broken);
                console.log('next_block:', data.next_block);
                if (res.ok) {
                    tamperedHash.value = data.tampered_hash;
                    if (data.next_block) {
                        nextBlockPrevHash.value = data.next_block.prev_hash || '';
                        console.log('nextBlockPrevHash:', nextBlockPrevHash.value);
                    } else {
                        nextBlockPrevHash.value = '';
                    }
                    // Fix: Also check hash mismatch for last block (no next block to compare)
                    chainBroken.value = data.chain_broken || (data.tampered_hash !== originalHash.value);
                    console.log('chainBroken set to:', chainBroken.value);
                }
            } catch (e) {
                console.error('Tamper check failed', e);
            }
        };

        const confirmTamper = async () => {
            if (!tamperBlock.value) return;
            try {
                const result = await api('/api/chain/tamper/confirm', 'POST', {
                    block_index: tamperBlock.value.index,
                    transactions: normalizeTransactions(tamperBlock.value.transactions)
                });
                showToast('数据已永久写入区块链！区块 #' + result.block_index, 'success');
                originalHash.value = result.new_hash;
                await loadChain();
                const idx = tamperBlock.value.index;
                isInitialLoad.value = true;
                tamperBlock.value = JSON.parse(JSON.stringify(chain.value[idx]));
                setTimeout(async () => {
                    isInitialLoad.value = false;
                    await checkTampered();
                }, 100);
            } catch (e) {}
        };

        const validateChain = async () => {
            try {
                chainValidation.value = await api('/api/chain/validate');
            } catch (e) {
                chainValidation.value = null;
            }
        };

        const verifyBottle = async () => {
            if (!verifyId.value) return;
            try {
                verifyResult.value = await api('/api/verify/' + verifyId.value);
                await validateChain();
            } catch (e) {
                verifyResult.value = null;
            }
        };

        let debounceTimer = null;
        watch(tamperBlock, () => {
            if (!tamperBlock.value || isInitialLoad.value) return;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                checkTampered();
            }, 300);
        }, { deep: true });

        const resetChain = async () => {
            if (!confirm('确定要清除所有数据吗？此操作不可恢复！')) return;
            try {
                await api('/api/chain/reset', 'POST');
                showToast('区块链已重置', 'success');
                await loadChain();
                await loadNFTs();
                verifyResult.value = null;
                chainValidation.value = null;
                tamperBlock.value = null;
                tamperBlockIndex.value = null;
            } catch (e) {}
        };

        onMounted(() => {
            loadChain();
            loadNFTs();
        });

        return {
            currentView, loading, toasts, chain, nfts,
            verifyId, verifyResult, verifyBottle, chainValidation, validateChain,
            mintData, mintNFT,
            logisticsData, logSensor,
            transferData, transferNFT,
            mineBlock, resetChain,
            formatDate, shortHash,
            selectedBlockIndex, selectedBlock, selectBlock,
            switchToExplorer,
            tamperBlockIndex, tamperBlock, originalHash, tamperedHash, nextBlockPrevHash, chainBroken,
            loadTamperBlock, confirmTamper
        };
    }
}).mount('#app');
