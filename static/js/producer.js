document.addEventListener('DOMContentLoaded', () => {
    const mintForm = document.getElementById('mintForm');
    const submitBtn = mintForm.querySelector('button[type="submit"]');
    const nftTableBody = document.querySelector('#nftTable tbody');
    const mineBtn = document.getElementById('mineBtn');

    loadNFTs();

    mintForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            producer: document.getElementById('producer').value,
            vintage: document.getElementById('vintage').value,
            grape: document.getElementById('grape').value,
            batch: document.getElementById('batch').value,
            owner: document.getElementById('owner').value,
        };
        UI.setLoading(submitBtn, true, '铸造中...');
        try {
            const result = await API.mintNFT(data);
            UI.toast(`NFT 创建成功！通证编号: ${result.token_id}，请点击"挖矿确认交易"`, 'success');
            mintForm.reset();
        } catch (err) {
            UI.toast(err.message, 'error');
        } finally {
            UI.setLoading(submitBtn, false);
        }
    });

    mineBtn.addEventListener('click', async () => {
        UI.setLoading(mineBtn, true, '挖矿中...');
        try {
            const result = await API.mineBlock();
            UI.toast(`区块 #${result.block.index} 挖矿成功！交易已确认上链`, 'success');
            loadNFTs();
        } catch (err) {
            UI.toast(err.message, 'error');
        } finally {
            UI.setLoading(mineBtn, false);
        }
    });

    async function loadNFTs() {
        try {
            const data = await API.getAllNFTs();
            renderTable(data.nfts);
        } catch (err) {
            console.error("加载 NFT 失败", err);
        }
    }

    function renderTable(nfts) {
        nftTableBody.innerHTML = '';
        if (!nfts || nfts.length === 0) {
            const row = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 5;
            td.textContent = '暂无已铸造的红酒';
            row.appendChild(td);
            nftTableBody.appendChild(row);
            return;
        }
        nfts.forEach(nft => {
            const row = document.createElement('tr');
            const createCell = (text) => {
                const td = document.createElement('td');
                td.textContent = text;
                return td;
            };
            const tokenCell = createCell(nft.token_id);
            tokenCell.classList.add('mono');
            row.appendChild(tokenCell);
            row.appendChild(createCell(`${nft.metadata.vintage} ${nft.metadata.grape}`));
            row.appendChild(createCell(nft.metadata.batch));
            const ownerCell = createCell(UI.shortHash(nft.owner));
            ownerCell.classList.add('mono');
            row.appendChild(ownerCell);
            const statusCell = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = `badge ${nft.status === 'OK' ? 'badge-ok' : 'badge-damaged'}`;
            badge.textContent = nft.status === 'OK' ? '完好' : '受损';
            statusCell.appendChild(badge);
            row.appendChild(statusCell);
            nftTableBody.appendChild(row);
        });
    }
});
