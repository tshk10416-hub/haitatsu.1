// 1. 地図の初期化
const map = L.map('map').setView([35.681236, 139.767125], 13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let currentMarker = null;
let savedDestinations = JSON.parse(localStorage.getItem('destinations')) || [];
const markersLayer = L.layerGroup().addTo(map);

// 2. 地図クリック時の処理
map.on('click', async function(e) {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;

    if (currentMarker) map.removeLayer(currentMarker);
    currentMarker = L.marker([lat, lng]).addTo(map);

    document.getElementById('latInput').value = lat;
    document.getElementById('lngInput').value = lng;

    document.getElementById('addressInput').value = "住所を取得中...";
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
        const data = await response.json();
        document.getElementById('addressInput').value = data.display_name || "住所不明";
    } catch (error) {
        document.getElementById('addressInput').value = "";
        alert("住所の取得に失敗しました。手動で入力してください。");
    }
});

// 3. 登録ボタンのイベントリスナー
document.getElementById('addBtn').addEventListener('click', addDestination);

function addDestination() {
    const address = document.getElementById('addressInput').value;
    const name = document.getElementById('nameInput').value;
    const company = document.getElementById('companyInput').value;
    const lat = document.getElementById('latInput').value;
    const lng = document.getElementById('lngInput').value;

    if (!lat || !address) {
        alert("地図をクリックして場所を指定してください。");
        return;
    }

    const newDest = {
        id: Date.now(),
        address: address,
        name: name,
        company: company,
        lat: parseFloat(lat),
        lng: parseFloat(lng)
    };

    savedDestinations.push(newDest);
    saveToStorage();
    
    // フォームクリア
    document.getElementById('nameInput').value = '';
    document.getElementById('companyInput').value = '';
    document.getElementById('addressInput').value = '';
    if (currentMarker) map.removeLayer(currentMarker);
    
    renderList();
    renderMarkers();
}

// 4. データ保存
function saveToStorage() {
    localStorage.setItem('destinations', JSON.stringify(savedDestinations));
}

// 5. リスト描画
function renderList(filterText = "") {
    const listArea = document.getElementById('listArea');
    listArea.innerHTML = "";

    const filtered = savedDestinations.filter(d => {
        const searchStr = (d.address + d.name + d.company).toLowerCase();
        return searchStr.includes(filterText.toLowerCase());
    });

    filtered.forEach(d => {
        const div = document.createElement('div');
        div.className = 'destination-item';
        // アイテムクリックで地図移動
        div.onclick = () => {
            map.setView([d.lat, d.lng], 16);
        };

        div.innerHTML = `
            <strong>${d.name ? d.name : '(名前なし)'} ${d.company ? '/ ' + d.company : ''}</strong>
            <span>${d.address}</span>
            <div class="coords">
                <button class="delete-btn" data-id="${d.id}">削除</button>
            </div>
        `;
        listArea.appendChild(div);
    });

    // 削除ボタンのイベント設定（生成後に行う）
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation(); // 親要素のクリックイベントを止める
            deleteItem(parseInt(e.target.dataset.id));
        });
    });
}

// 6. ピン描画
function renderMarkers() {
    markersLayer.clearLayers();
    savedDestinations.forEach(d => {
        L.marker([d.lat, d.lng])
            .bindPopup(`<b>${d.name}</b><br>${d.company}<br>${d.address}`)
            .addTo(markersLayer);
    });
}

// 7. 検索イベント
document.getElementById('searchInput').addEventListener('keyup', function() {
    renderList(this.value);
});

// 8. 削除機能
function deleteItem(id) {
    if(confirm('削除しますか？')) {
        savedDestinations = savedDestinations.filter(d => d.id !== id);
        saveToStorage();
        renderList(document.getElementById('searchInput').value);
        renderMarkers();
    }
}

// 初期表示
renderList();
renderMarkers();