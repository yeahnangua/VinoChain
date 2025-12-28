document.addEventListener('DOMContentLoaded', () => {
    const logisticsForm = document.getElementById('logisticsForm');
    const bottleIdInput = document.getElementById('bottleId');
    const tempInput = document.getElementById('temperature');
    const locationInput = document.getElementById('location');
    const submitBtn = logisticsForm.querySelector('button[type="submit"]');
    const warningBox = document.getElementById('tempWarning');
    const mineBtn = document.getElementById('mineBtn');
    const historyBottleId = document.getElementById('historyBottleId');
    const loadHistoryBtn = document.getElementById('loadHistoryBtn');
    const sensorHistoryDiv = document.getElementById('sensorHistory');

    tempInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (val > 25) {
            warningBox.style.display = 'block';
            warningBox.textContent = `WARNING: ${val}°C exceeds the safe limit (25°C). This may flag the wine as damaged!`;
        } else {
            warningBox.style.display = 'none';
        }
    });

    logisticsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = bottleIdInput.value.trim();
        const temp = parseFloat(tempInput.value);
        const loc = locationInput.value.trim();
        if (!id || isNaN(temp) || !loc) {
            UI.toast('Please fill all fields', 'warning');
            return;
        }
        UI.setLoading(submitBtn, true, 'Logging...');
        try {
            const result = await API.logSensor(id, temp, loc);
            UI.toast(`Sensor data logged! TX: ${UI.shortHash(result.tx_id)}. Click "Mine" to confirm.`, 'success');
            logisticsForm.reset();
            warningBox.style.display = 'none';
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
        } catch (err) {
            UI.toast(err.message, 'error');
        } finally {
            UI.setLoading(mineBtn, false);
        }
    });

    loadHistoryBtn.addEventListener('click', async () => {
        const id = historyBottleId.value.trim();
        if (!id) return;
        try {
            const data = await API.getSensorHistory(id);
            renderHistory(data.readings);
        } catch (err) {
            UI.toast(err.message, 'error');
        }
    });

    function renderHistory(readings) {
        sensorHistoryDiv.innerHTML = '';
        if (!readings || readings.length === 0) {
            const p = document.createElement('p');
            p.textContent = 'No sensor data found for this bottle.';
            sensorHistoryDiv.appendChild(p);
            return;
        }
        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['Time', 'Temperature', 'Location'].forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);
        const tbody = document.createElement('tbody');
        readings.forEach(r => {
            const row = document.createElement('tr');
            const timeCell = document.createElement('td');
            timeCell.textContent = UI.formatDate(r.timestamp);
            const tempCell = document.createElement('td');
            tempCell.textContent = `${r.temperature}°C`;
            if (r.temperature > 25) {
                tempCell.style.color = 'var(--danger)';
                tempCell.style.fontWeight = 'bold';
            }
            const locCell = document.createElement('td');
            locCell.textContent = r.location;
            row.appendChild(timeCell);
            row.appendChild(tempCell);
            row.appendChild(locCell);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        sensorHistoryDiv.appendChild(table);
    }
});
