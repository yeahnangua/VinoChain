document.addEventListener('DOMContentLoaded', () => {
    const transferForm = document.getElementById('transferForm');
    const submitBtn = transferForm.querySelector('button[type="submit"]');
    const bottleSelect = document.getElementById('bottleSelect');
    const recipientInput = document.getElementById('recipient');
    const mineBtn = document.getElementById('mineBtn');

    loadBottles();

    async function loadBottles() {
        try {
            const data = await API.getAllNFTs();
            data.nfts.forEach(nft => {
                const option = document.createElement('option');
                option.value = nft.token_id;
                option.textContent = `${nft.token_id} - ${nft.metadata.vintage} ${nft.metadata.grape}`;
                bottleSelect.appendChild(option);
            });
        } catch (err) {
            UI.toast('Error loading bottles', 'error');
        }
    }

    transferForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = bottleSelect.value;
        const recipient = recipientInput.value.trim();
        if (!id || !recipient) return;
        UI.setLoading(submitBtn, true, 'Transferring...');
        try {
            const result = await API.transferNFT(id, recipient);
            UI.toast(`Transfer initiated! TX: ${UI.shortHash(result.tx_id)}. Click "Mine" to confirm.`, 'success');
            transferForm.reset();
        } catch (err) {
            UI.toast(err.message, 'error');
        } finally {
            UI.setLoading(submitBtn, false);
        }
    });

    mineBtn.addEventListener('click', async () => {
        UI.setLoading(mineBtn, true, 'Mining...');
        try {
            const result = await API.mineBlock();
            UI.toast(`Block #${result.block.index} mined successfully!`, 'success');
            bottleSelect.innerHTML = '<option value="">-- Select a bottle --</option>';
            loadBottles();
        } catch (err) {
            UI.toast(err.message, 'error');
        } finally {
            UI.setLoading(mineBtn, false);
        }
    });
});
