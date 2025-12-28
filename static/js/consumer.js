document.addEventListener('DOMContentLoaded', () => {
    const verifyForm = document.getElementById('verifyForm');
    const bottleIdInput = document.getElementById('bottleIdInput');
    const submitBtn = verifyForm.querySelector('button[type="submit"]');
    const resultSection = document.getElementById('verificationResult');
    const sealEl = document.getElementById('authenticitySeal');
    const sealIcon = document.getElementById('sealIcon');
    const sealText = document.getElementById('sealText');
    const metaProducer = document.getElementById('metaProducer');
    const metaVintage = document.getElementById('metaVintage');
    const metaGrape = document.getElementById('metaGrape');
    const metaBatch = document.getElementById('metaBatch');
    const metaOwner = document.getElementById('metaOwner');
    const timelineContainer = document.getElementById('lifecycleTimeline');

    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = bottleIdInput.value.trim();
        if (!id) return;
        UI.setLoading(submitBtn, true, '验证中...');
        try {
            const data = await API.verify(id);
            renderResult(data);
        } catch (err) {
            UI.toast(err.message, 'error');
            resultSection.style.display = 'none';
        } finally {
            UI.setLoading(submitBtn, false);
        }
    });

    function renderResult(data) {
        resultSection.style.display = 'block';
        const { nft, status, history } = data;

        sealEl.className = 'seal';
        if (status === 'OK') {
            sealEl.classList.add('valid');
            sealIcon.textContent = '✓';
            sealText.textContent = '正品认证 · 品质完好';
            sealText.style.color = 'var(--success)';
        } else {
            sealEl.classList.add('invalid');
            sealIcon.textContent = '⚠';
            sealText.textContent = '品质受损风险';
            sealText.style.color = 'var(--danger)';
        }

        metaProducer.textContent = nft.metadata.producer;
        metaVintage.textContent = nft.metadata.vintage;
        metaGrape.textContent = nft.metadata.grape;
        metaBatch.textContent = nft.metadata.batch;
        metaOwner.textContent = UI.shortHash(nft.owner);

        timelineContainer.innerHTML = '';
        addTimelineItem(nft.created_at, '铸造上链', `由 ${nft.metadata.producer} 创建`);

        history.forEach(tx => {
            if (tx.tx_type === 'TRANSFER') {
                addTimelineItem(tx.timestamp, '所有权转让', `从 ${UI.shortHash(tx.payload.from)} 转至 ${UI.shortHash(tx.payload.to)}`);
            } else if (tx.tx_type === 'SENSOR') {
                addTimelineItem(tx.timestamp, '传感器记录', `温度: ${tx.payload.temperature}°C · 位置: ${tx.payload.location}`);
            }
        });
    }

    function addTimelineItem(timestamp, title, desc) {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        const marker = document.createElement('div');
        marker.className = 'timeline-marker';
        const content = document.createElement('div');
        content.className = 'timeline-content';
        const dateDiv = document.createElement('div');
        dateDiv.className = 'timeline-date';
        dateDiv.textContent = UI.formatDate(timestamp);
        const h4 = document.createElement('h4');
        h4.textContent = title;
        const p = document.createElement('p');
        p.textContent = desc;
        content.appendChild(dateDiv);
        content.appendChild(h4);
        content.appendChild(p);
        item.appendChild(marker);
        item.appendChild(content);
        timelineContainer.appendChild(item);
    }
});
