// ==================== Firebase 라이브러리 불러오기 ====================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-app.js";
import { getDatabase, ref, get, set } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-database.js";

// ==================== Firebase 설정 ====================
const firebaseConfig = {
    apiKey: "AIzaSyBWVBByE6xtdM5WWl3EjZfzG_s92cG3wFQ",
    authDomain: "clink-aee48.firebaseapp.com",
    databaseURL: "https://clink-aee48-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "clink-aee48",
    storageBucket: "clink-aee48.firebasestorage.app",
    messagingSenderId: "6494204529",
    appId: "1:6494204529:web:cd17c4d86c800afef0e1d0",
    measurementId: "G-KKVCXTK1LS"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

document.addEventListener('DOMContentLoaded', async () => {
    // ==================== 설정 ====================
    const ADMIN_EMAILS = ["geonho0827@pess.cnehs.kr"]; 
    
    // ==================== 기본 데이터 ====================
    const defaultClubs = [
        { id: 1, name: "픽셀 마스터", intro: "게임 개발부터 그래픽 디자인까지 디지털 아트를 창조합니다.", clubType: "진로 동아리", category: "프로그래밍" },
        { id: 2, name: "앙상블", intro: "다양한 악기로 아름다운 하모니를 만드는 기악 합주 동아리입니다.", clubType: "자율 동아리", category: "문화" },
        { id: 3, name: "온정", intro: "지역 사회에 따뜻한 도움의 손길을 전하는 봉사 동아리입니다.", clubType: "자율 동아리", category: "사회봉사" },
        { id: 4, name: "아르키메데스", intro: "수학적 원리를 탐구하고 실생활의 문제를 논리적으로 해결합니다.", clubType: "진로 동아리", category: "학술" },
        { id: 5, name: "스매시", intro: "배드민턴을 통해 체력을 기르고 부원 간의 우정을 쌓습니다.", clubType: "자율 동아리", category: "체육" }
    ];
    const defaultCategories = ["미디어", "문화", "프로그래밍", "학술", "사회봉사", "체육", "어학", "발명", "창업"];

    // ==================== 상태 변수 ====================
    let clubsData = [];
    let noticesData = [];
    let categoriesData = [];
    
    let editingClubId = null;
    let selectedClubType = ""; 
    let selectedCategoryForClub = ""; 

    // ==================== DOM 요소 선택 ====================
    const views = {
        home: document.getElementById('home-view'),
        search: document.getElementById('search-view'),
        notice: document.getElementById('notice-view'),
        admin: document.getElementById('admin-view')
    };

    const menus = {
        home: document.getElementById('menu-home'),
        search: document.getElementById('menu-search'),
        notice: document.getElementById('menu-notice'),
        admin: document.getElementById('menu-admin')
    };

    const modals = {
        login: document.getElementById('login-modal'),
        club: document.getElementById('club-modal'),
        notice: document.getElementById('notice-add-modal'),
        detail: document.getElementById('detail-modal') 
    };

    const clubResults = document.getElementById('club-results');
    const noticeList = document.getElementById('notice-list');

    // ==================== 데이터 저장 함수 ====================
    function saveClubs() {
        localStorage.setItem('clubsData', JSON.stringify(clubsData));
        set(ref(db, 'clubs'), clubsData).catch(error => console.error(error));
    }
    function saveNotices() {
        localStorage.setItem('noticesData', JSON.stringify(noticesData));
        set(ref(db, 'notices'), noticesData).catch(error => console.error(error));
    }
    function saveCategories() {
        localStorage.setItem('categoriesData', JSON.stringify(categoriesData));
        set(ref(db, 'categories'), categoriesData).catch(error => console.error(error));
    }

    async function fetchInitialData() {
        try {
            const clubsSnap = await get(ref(db, 'clubs'));
            clubsData = clubsSnap.exists() ? clubsSnap.val().filter(c => c !== null) : (JSON.parse(localStorage.getItem('clubsData')) || [...defaultClubs]);

            const noticesSnap = await get(ref(db, 'notices'));
            noticesData = noticesSnap.exists() ? noticesSnap.val().filter(n => n !== null) : (JSON.parse(localStorage.getItem('noticesData')) || []);

            const catSnap = await get(ref(db, 'categories'));
            categoriesData = catSnap.exists() ? catSnap.val().filter(c => c !== null) : (JSON.parse(localStorage.getItem('categoriesData')) || [...defaultCategories]);

        } catch (error) {
            console.error("Firebase 데이터 로드 에러:", error);
            clubsData = JSON.parse(localStorage.getItem('clubsData')) || [...defaultClubs];
            noticesData = JSON.parse(localStorage.getItem('noticesData')) || [];
            categoriesData = JSON.parse(localStorage.getItem('categoriesData')) || [...defaultCategories];
        }

        renderDynamicUI();
        renderClubs();
        renderNotices();
        updateAdminDashboard();
    }

    // ==================== UI 동적 생성 ====================
    function renderDynamicUI() {
        const searchFilterGroup = document.getElementById('search-filter-group');
        if (searchFilterGroup) {
            // 변경된 부분: 진로 동아리(파란색), 자율 동아리(연한 파란색) 필터 추가
            let html = `
                <div style="margin-bottom: 15px; display: flex; flex-wrap: wrap; gap: 8px; border-bottom: 1px dashed var(--border); padding-bottom: 15px;">
                    <span class="filter-tag" data-val="" style="cursor:pointer; display:inline-block; padding: 8px 16px; border-radius: 20px; background: var(--border); color: var(--text); font-weight: 700; font-size: 14px; transition: all 0.2s;">전체보기</span>
                    <span class="filter-tag" data-val="진로 동아리" style="cursor:pointer; display:inline-block; padding: 8px 16px; border-radius: 20px; background: #3b82f6; color: white; font-weight: 700; font-size: 14px; transition: all 0.2s;">진로 동아리</span>
                    <span class="filter-tag" data-val="자율 동아리" style="cursor:pointer; display:inline-block; padding: 8px 16px; border-radius: 20px; background: #22c23a; color: #f4f4f4; font-weight: 700; font-size: 14px; transition: all 0.2s;">자율 동아리</span>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
            `;
            
            const maxVisible = 7;
            categoriesData.forEach((cat, index) => {
                const isHidden = index >= maxVisible ? 'display: none;' : '';
                const extraClass = index >= maxVisible ? 'hidden-category' : '';
                html += `<span class="filter-tag ${extraClass}" data-val="${cat}" style="cursor:pointer; display:inline-block; padding: 8px 16px; border-radius: 20px; background: var(--bg-light); border: 1px solid var(--border); color: var(--gray); font-size: 14px; font-weight: 600; transition: all 0.2s; ${isHidden}">${cat}</span>`;
            });

            if (categoriesData.length > maxVisible) {
                html += `<span id="more-categories-btn" style="cursor:pointer; display:inline-block; padding: 7px 14px; font-size: 13px; font-weight: 800; color: #94a3b8; border: 1px solid #cbd5e1; border-radius: 20px; transition: all 0.2s; background: transparent;">MORE +</span>`;
            }

            html += `</div>`;
            searchFilterGroup.innerHTML = html;
            
            // 호버 및 클릭 효과 (색상 고정)
            document.querySelectorAll('#search-filter-group .filter-tag').forEach(tag => {
                const val = tag.getAttribute('data-val');
                
                tag.onmouseover = () => { 
                    if(val === "") { 
                        tag.style.background = 'var(--border)'; tag.style.color = 'var(--text)'; 
                    } else if(val === "진로 동아리" || val === "자율 동아리") {
                        tag.style.opacity = '0.8';
                    } else {
                        tag.style.background = 'var(--border)'; tag.style.color = 'var(--text)';
                    }
                };
                
                tag.onmouseout = () => { 
                    if(val === "") { 
                        tag.style.background = 'var(--border)'; tag.style.color = 'var(--text)'; 
                    } else if(val === "진로 동아리") {
                        tag.style.background = '#0062ff'; tag.style.color = 'white'; tag.style.opacity = '1';
                    } else if(val === "자율 동아리") {
                        tag.style.background = '#22c23a'; tag.style.color = '#f4f4f4'; tag.style.opacity = '1';
                    } else { 
                        tag.style.background = 'var(--bg-light)'; tag.style.color = 'var(--gray)'; 
                    }
                };
                
                tag.onclick = () => {
                    document.getElementById('main-search-input').value = val;
                    renderClubs(val);
                };
            });

            const moreBtn = document.getElementById('more-categories-btn');
            if (moreBtn) {
                moreBtn.onclick = () => {
                    const hiddenTags = document.querySelectorAll('.hidden-category');
                    const isExpanded = moreBtn.innerText === "FOLD -";
                    hiddenTags.forEach(tag => { tag.style.display = isExpanded ? 'none' : 'inline-block'; });
                    moreBtn.innerText = isExpanded ? "MORE +" : "FOLD -";
                    moreBtn.style.color = isExpanded ? "#94a3b8" : "var(--primary)";
                    moreBtn.style.borderColor = isExpanded ? "#cbd5e1" : "var(--primary)";
                };
            }
        }
        renderAdminLists();
    }

    function renderAdminLists() {
        const adminCatList = document.getElementById('admin-category-list');
        adminCatList.innerHTML = categoriesData.map((cat, idx) => `
            <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-light); padding: 12px 18px; border-radius: 10px; border: 1px solid var(--border);">
                <span style="font-weight: 600;">${cat}</span>
                <div style="display:flex; gap:15px;">
                    <i class="fa-solid fa-pen-to-square edit-cat" data-idx="${idx}" style="cursor:pointer; color:#3b82f6; transition: 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'"></i>
                    <i class="fa-solid fa-trash-can delete-cat" data-idx="${idx}" style="cursor:pointer; color:#ef4444; transition: 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'"></i>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('.delete-cat').forEach(btn => btn.onclick = (e) => {
            if(confirm("이 카테고리를 삭제하시겠습니까?")) {
                categoriesData.splice(e.target.dataset.idx, 1); saveCategories(); renderDynamicUI();
            }
        });
        document.querySelectorAll('.edit-cat').forEach(btn => btn.onclick = (e) => {
            const idx = e.target.dataset.idx;
            const newName = prompt("새 카테고리 이름을 입력하세요", categoriesData[idx]);
            if(newName && newName.trim()) {
                categoriesData[idx] = newName.trim(); saveCategories(); renderDynamicUI();
            }
        });
    }

    document.getElementById('add-category-btn').onclick = () => {
        const input = document.getElementById('new-category-input');
        if(input.value.trim()) {
            categoriesData.push(input.value.trim()); input.value = ''; saveCategories(); renderDynamicUI();
        }
    };

    // ==================== 페이지 전환 ====================
    function showPage(pageId) {
        Object.values(views).forEach(v => { if (v) v.style.display = 'none'; });
        Object.values(menus).forEach(m => { if (m) m.classList.remove('active'); });

        const targetView = views[pageId];
        if (targetView) targetView.style.display = 'block';
        if (menus[pageId]) menus[pageId].classList.add('active');
        
        window.scrollTo(0, 0);

        if (pageId === 'search') renderClubs(document.getElementById('main-search-input').value);
        else if (pageId === 'notice') renderNotices();
        else if (pageId === 'admin') updateAdminDashboard();
    }

    // 모달 내 진로/자율 버튼 렌더링
    function renderClubTypeButtons(selected = "") {
        selectedClubType = selected;
        const container = document.getElementById('club-type-buttons');
        container.innerHTML = ["진로 동아리", "자율 동아리"].map(type => `
            <button type="button" class="modal-type-btn" data-val="${type}" 
                style="padding: 8px 16px; border-radius: 20px; border: 1px solid var(--border); background: ${type === selected ? '#4f46e5' : 'var(--bg-light)'}; color: ${type === selected ? 'white' : 'var(--gray)'}; cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.2s;">
                ${type}
            </button>
        `).join('');

        container.querySelectorAll('.modal-type-btn').forEach(btn => {
            btn.onclick = () => renderClubTypeButtons(btn.getAttribute('data-val'));
        });
    }

    // 모달 내 카테고리 버튼 렌더링
    function renderClubCategoryButtons(selected = "") {
        selectedCategoryForClub = selected;
        const container = document.getElementById('club-category-buttons');
        container.innerHTML = categoriesData.map(cat => `
            <button type="button" class="modal-cat-btn" data-val="${cat}" 
                style="padding: 8px 16px; border-radius: 20px; border: 1px solid var(--border); background: ${cat === selected ? '#10b981' : 'var(--bg-light)'}; color: ${cat === selected ? 'white' : 'var(--gray)'}; cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.2s;">
                ${cat}
            </button>
        `).join('');

        container.querySelectorAll('.modal-cat-btn').forEach(btn => {
            btn.onclick = () => renderClubCategoryButtons(btn.getAttribute('data-val'));
        });
    }

    // ==================== 상세 보기 (확대) 모달 로직 ====================
    function openClubDetail(id) {
        const club = clubsData.find(c => c.id === id);
        if(!club) return;
        
        const typeStr = club.clubType || "진로/자율"; 
        const catStr = club.category || "기타";

        document.getElementById('detail-modal-content').innerHTML = `
            <div style="margin-bottom: 15px; display: flex; gap: 8px;">
                <span style="background: var(--bg-light); border: 1px solid var(--primary); color: var(--primary); padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 800;">${typeStr}</span>
                <span style="background: var(--bg-light); border: 1px solid var(--border); color: var(--gray); padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${catStr}</span>
            </div>
            <h2 style="font-size: 28px; font-weight: 900; margin-bottom: 20px; color: var(--text);">${club.name}</h2>
            <p style="font-size: 15px; line-height: 1.6; color: var(--text); white-space: pre-wrap; background: var(--bg-light); padding: 20px; border-radius: 12px;">${club.intro}</p>
        `;
        modals.detail.style.display = 'flex';
    }

    function openNoticeDetail(id) {
        const notice = noticesData.find(n => n.id === id);
        if(!notice) return;
        
        document.getElementById('detail-modal-content').innerHTML = `
            <div style="margin-bottom: 15px;">
                <span style="background:linear-gradient(135deg, rgba(79,70,229,0.1), rgba(124,58,237,0.1)); color:var(--primary); padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 800;">모집 중</span>
            </div>
            <h2 style="font-size: 28px; font-weight: 900; margin-bottom: 10px; color: var(--text);">${notice.clubName}</h2>
            <p style="color:#e11d48; font-size:14px; font-weight:700; margin-bottom:20px;"><i class="fa-solid fa-calendar"></i> ${notice.period}</p>
            <p style="font-size: 15px; line-height: 1.6; color: var(--text); margin-bottom: 30px; white-space: pre-wrap; background: var(--bg-light); padding: 20px; border-radius: 12px;">${notice.description}</p>
            ${notice.link ? `<a href="${notice.link}" target="_blank" style="display:block; text-align:center; padding:15px; background: var(--primary); color: white; border-radius:12px; font-weight:700; text-decoration:none;">지원하기</a>` : ''}
        `;
        modals.detail.style.display = 'flex';
    }

    document.getElementById('close-detail-modal').onclick = () => {
        modals.detail.style.display = 'none';
    };

    // ==================== 동아리 및 공고 렌더링 ====================
    function renderClubs(filter = '') {
        clubResults.innerHTML = '';
        const term = filter.toLowerCase().trim();
        const filteredClubs = clubsData.filter(club => {
            const searchText = `${club.name} ${club.intro} ${club.category} ${club.clubType || ''}`.toLowerCase();
            return !term || searchText.includes(term);
        });

        if (filteredClubs.length === 0 && term) {
            document.getElementById('search-empty-state').style.display = 'block';
            document.getElementById('search-result-count').textContent = '검색 결과 없음';
        } else {
            document.getElementById('search-empty-state').style.display = 'none';
            document.getElementById('search-result-count').textContent = `총 ${filteredClubs.length}개의 동아리`;
        }

        filteredClubs.forEach((club, index) => {
            const card = document.createElement('div');
            card.className = 'club-card';
            card.dataset.clubId = club.id;
            card.style.animationDelay = `${index * 0.05}s`;
            
            const typeStr = club.clubType || "진로/자율"; 
            const catStr = club.category || "기타";

            card.innerHTML = `
                <div class="card-header">
                    <span class="club-title">${club.name}</span>
                    <i class="fa-solid fa-ellipsis-v delete-btn" style="cursor: pointer; color: #cbd5e1; padding: 5px;"></i>
                </div>
                <div style="color: var(--primary); font-size: 12px; font-weight: 800; margin-bottom: 5px;">${typeStr}</div>
                <p class="club-intro">${club.intro}</p>
                <div class="club-tags">
                    <span class="small-tag">${catStr}</span>
                </div>
                <div class="club-actions" style="display: none; margin-top: 15px; padding-top: 15px; border-top: 1px dashed var(--border); gap: 10px;">
                    <button class="edit-club-btn" style="flex: 1; padding: 10px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;"><i class="fa-solid fa-pen-to-square"></i> 수정</button>
                    <button class="delete-club-btn" style="flex: 1; padding: 10px; background: #ef4444; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;"><i class="fa-solid fa-trash-can"></i> 삭제</button>
                </div>
            `;
            clubResults.appendChild(card);

            card.onclick = () => openClubDetail(club.id);

            card.querySelector('.delete-btn').onclick = (e) => {
                e.stopPropagation();
                if (!document.body.classList.contains('admin-active')) return;
                const actionsDiv = card.querySelector('.club-actions');
                document.querySelectorAll('.club-actions').forEach(a => a.style.display = 'none');
                actionsDiv.style.display = 'flex';
            };
            card.querySelector('.edit-club-btn').onclick = (e) => {
                e.stopPropagation(); openEditModal(club.id);
            };
            card.querySelector('.delete-club-btn').onclick = (e) => {
                e.stopPropagation();
                if (confirm('이 동아리를 삭제할까요?')) {
                    clubsData = clubsData.filter(c => c.id !== club.id);
                    saveClubs(); renderClubs(filter);
                }
            };
        });
    }

    function renderNotices() {
        noticeList.innerHTML = '';
        if (noticesData.length === 0) {
            document.getElementById('notice-empty-state').style.display = 'block'; return;
        }
        document.getElementById('notice-empty-state').style.display = 'none';

        noticesData.forEach((notice, index) => {
            const card = document.createElement('div');
            card.className = 'notice-card';
            card.dataset.noticeId = notice.id;
            card.style.animationDelay = `${index * 0.05}s`;
            
            // 변경된 부분: 자세히 보기 텍스트를 "지원하기"로 수정
            card.innerHTML = `
                <div style="position: relative; display: flex; flex-direction: column; height: 100%;">
                    <i class="notice-delete-btn fa-solid fa-xmark" style="position:absolute; top:-4px; right:-4px; cursor: pointer; font-size: 16px; color: #cbd5e1; padding: 5px;"></i>
                    
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; padding-right: 20px;">
                        <span style="background:linear-gradient(135deg, rgba(79,70,229,0.1), rgba(124,58,237,0.1)); color:var(--primary); padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 800; white-space: nowrap;">모집 중</span>
                        <span style="font-weight:800; font-size: 16px; color: var(--text); display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden;">${notice.clubName}</span>
                    </div>
                    
                    <p style="color:#e11d48; font-size:12px; font-weight:700; margin-bottom:8px;"><i class="fa-solid fa-calendar"></i> ${notice.period}</p>
                    
                    <p style="color:var(--gray); font-size:13px; line-height:1.4; margin-bottom:15px; display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden; text-overflow:ellipsis; word-break:keep-all;">${notice.description}</p>
                    
                    <button class="dummy-btn" style="margin-top: auto; display:block; width: 100%; text-align:center; padding:10px; background: var(--bg-light); border: 1px solid var(--border); border-radius:8px; color: var(--text); font-size: 13px; font-weight:700; transition: all 0.2s; pointer-events: none;">지원하기</button>
                </div>
            `;
            noticeList.appendChild(card);

            // 공고 카드 클릭 시 상세 보기 열기 (이미 연결되어 있어서 배너 누르면 확대됨)
            card.onclick = () => openNoticeDetail(notice.id);

            card.querySelector('.notice-delete-btn').onclick = (e) => {
                e.stopPropagation();
                if (!document.body.classList.contains('admin-active')) return;
                if (confirm('이 공고를 삭제할까요?')) {
                    noticesData = noticesData.filter(n => n.id !== notice.id);
                    saveNotices(); renderNotices();
                }
            };
        });
    }

    // ==================== 모달 제어 및 폼 저장 ====================
    function openClubModal() {
        editingClubId = null;
        document.getElementById('club-modal-title').textContent = '새 동아리 등록';
        document.getElementById('club-name').value = '';
        document.getElementById('club-intro').value = '';
        renderClubTypeButtons(""); 
        renderClubCategoryButtons(""); 
        modals.club.style.display = 'flex';
    }

    function openEditModal(clubId) {
        editingClubId = clubId;
        const club = clubsData.find(c => c.id === clubId);
        if (club) {
            document.getElementById('club-modal-title').textContent = '동아리 수정';
            document.getElementById('club-name').value = club.name;
            document.getElementById('club-intro').value = club.intro;
            renderClubTypeButtons(club.clubType || ""); 
            renderClubCategoryButtons(club.category || ""); 
            modals.club.style.display = 'flex';
        }
    }

    document.getElementById('save-club-btn').onclick = () => {
        const name = document.getElementById('club-name').value.trim();
        const intro = document.getElementById('club-intro').value.trim();
        const clubType = selectedClubType;
        const category = selectedCategoryForClub; 

        if (!name || !intro || !clubType || !category) {
            alert('이름, 소개, 동아리 구분, 카테고리를 모두 선택해주세요.'); return;
        }

        if (editingClubId) {
            const club = clubsData.find(c => c.id === editingClubId);
            if (club) {
                club.name = name; club.intro = intro; club.clubType = clubType; club.category = category;
            }
        } else {
            const newId = Math.max(...(clubsData.length ? clubsData.map(c => c.id) : [0]), 0) + 1;
            clubsData.push({ id: newId, name, intro, clubType, category });
        }

        saveClubs();
        renderClubs(document.getElementById('main-search-input').value);
        modals.club.style.display = 'none';
        editingClubId = null;
    };

    document.getElementById('save-notice-btn').onclick = () => {
        const clubName = document.getElementById('notice-club-name').value.trim();
        const period = document.getElementById('notice-period').value.trim();
        const description = document.getElementById('notice-desc').value.trim();
        const link = document.getElementById('notice-link').value.trim();

        if (!clubName || !period) { alert('필수 정보를 모두 입력해주세요.'); return; }

        const newId = Math.max(...(noticesData.length ? noticesData.map(n => n.id) : [0]), 0) + 1;
        noticesData.push({ id: newId, clubName, period, description, link, createdAt: new Date().toISOString() });
        saveNotices(); renderNotices();
        modals.notice.style.display = 'none';
    };

    // ==================== 구글 로그인 ====================
    function decodeJwtResponse(token) {
        let base64Url = token.split('.')[1];
        let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        let jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    }

    window.handleGoogleLogin = (response) => {
        const payload = decodeJwtResponse(response.credential);
        const email = payload.email;
        const userName = payload.name;
        
        if (email.toLowerCase().endsWith("@pess.cnehs.kr")) {
            modals.login.style.display = 'none';
            const userAvatarText = userName.charAt(0).toUpperCase();
            document.getElementById('user-profile').style.display = 'flex';
            document.getElementById('open-login-btn').style.display = 'none';
            document.getElementById('user-name').textContent = userName;
            document.getElementById('user-avatar-text').textContent = userAvatarText;
            
            localStorage.setItem('userEmail', email);
            localStorage.setItem('userName', userName);

            if (ADMIN_EMAILS.includes(email.toLowerCase())) {
                document.body.classList.add('admin-active');
                menus.admin.style.display = 'flex';
                document.getElementById('dev-panel').style.display = 'block';
                document.getElementById('search-view-add-club-btn').style.display = 'block';
                document.getElementById('notice-view-add-btn').style.display = 'block';
            }
        } else {
            alert("학교 공식 이메일 계정으로만 로그인할 수 있습니다.");
        }
    };

    document.getElementById('logout-btn').onclick = () => {
        if (confirm('로그아웃하시겠습니까?')) {
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userName');
            document.getElementById('user-profile').style.display = 'none';
            document.getElementById('open-login-btn').style.display = 'block';
            document.body.classList.remove('admin-active');
            menus.admin.style.display = 'none';
            document.getElementById('dev-panel').style.display = 'none';
            document.getElementById('search-view-add-club-btn').style.display = 'none';
            if(document.getElementById('notice-view-add-btn')) document.getElementById('notice-view-add-btn').style.display = 'none';
            showPage('home');
        }
    };

    const savedEmail = localStorage.getItem('userEmail');
    const savedName = localStorage.getItem('userName');
    if (savedEmail && savedName) {
        const userAvatarText = savedName.charAt(0).toUpperCase();
        document.getElementById('user-profile').style.display = 'flex';
        document.getElementById('open-login-btn').style.display = 'none';
        document.getElementById('user-name').textContent = savedName;
        document.getElementById('user-avatar-text').textContent = userAvatarText;

        if (ADMIN_EMAILS.includes(savedEmail.toLowerCase())) {
            document.body.classList.add('admin-active');
            menus.admin.style.display = 'flex';
            document.getElementById('dev-panel').style.display = 'block';
            document.getElementById('search-view-add-club-btn').style.display = 'block';
            document.getElementById('notice-view-add-btn').style.display = 'block';
        }
    }

    setTimeout(() => {
        if (window.google) {
            google.accounts.id.initialize({
                client_id: "378418673299-o1fdouo0re0unt3vm71tjrljdsaq4ori.apps.googleusercontent.com",
                callback: window.handleGoogleLogin
            });
            google.accounts.id.renderButton(
                document.getElementById("google-login-btn-container"),
                { theme: "outline", size: "large", width: 280, text: "signin_with" }
            );
        }
    }, 500);

    // ==================== 이벤트 바인딩 ====================
    document.getElementById('open-login-btn').onclick = () => modals.login.style.display = 'flex';
    document.getElementById('close-modal').onclick = () => modals.login.style.display = 'none';
    
    // 추가된 부분: 모집 공고 추가 버튼 연동
    document.getElementById('notice-view-add-btn').onclick = () => modals.notice.style.display = 'flex';
    
    document.getElementById('admin-notice-add-btn').onclick = () => modals.notice.style.display = 'flex';
    document.getElementById('close-notice-modal').onclick = () => modals.notice.style.display = 'none';
    document.getElementById('admin-club-add-btn').onclick = () => openClubModal();
    document.getElementById('close-club-modal').onclick = () => modals.club.style.display = 'none';
    
    document.getElementById('search-view-add-club-btn').onclick = () => openClubModal();
    document.getElementById('quick-add-club').onclick = () => openClubModal();
    document.getElementById('quick-add-notice').onclick = () => modals.notice.style.display = 'flex';

    menus.home.onclick = () => showPage('home');
    menus.search.onclick = () => showPage('search');
    menus.notice.onclick = () => showPage('notice');
    menus.admin.onclick = () => showPage('admin');
    
    document.getElementById('view-recommend-banner').onclick = () => {
        alert('아직 개발 중인 기능입니다. 조금만 기다려주세요! 🛠️');
    };

    document.getElementById('theme-toggle').onclick = () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    };
    if (localStorage.getItem('darkMode') === 'true') document.body.classList.add('dark-mode');

    const handleSearch = (inputEl) => {
        const val = inputEl.value;
        document.getElementById('main-search-input').value = val;
        showPage('search');
        renderClubs(val);
    };
    document.getElementById('home-search-btn').onclick = () => handleSearch(document.getElementById('home-search-input'));
    document.getElementById('home-search-input').onkeypress = (e) => { if(e.key === 'Enter') handleSearch(e.target); };
    document.getElementById('main-search-input').oninput = (e) => renderClubs(e.target.value);

    function updateAdminDashboard() {
        document.getElementById('total-clubs').textContent = clubsData.length;
        document.getElementById('total-notices').textContent = noticesData.length;
        const savedName = localStorage.getItem('userName');
        document.getElementById('logged-in-user').textContent = savedName || '-';
    }

    document.getElementById('reset-data-btn').onclick = () => {
        if (confirm('모든 데이터를 초기화하시겠습니까? (Firebase 데이터도 덮어씁니다)')) {
            clubsData = [...defaultClubs]; noticesData = [];
            categoriesData = ["미디어", "문화", "프로그래밍", "학술", "사회봉사", "체육", "어학", "발명", "창업"]; 
            saveClubs(); saveNotices(); saveCategories(); 
            renderDynamicUI(); updateAdminDashboard();
            alert('데이터가 초기화되었습니다.');
        }
    };
    document.getElementById('export-data-btn').onclick = () => {
        const data = { clubs: clubsData, notices: noticesData, categories: categoriesData };
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url;
        a.download = `clink-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click(); URL.revokeObjectURL(url);
    };
    document.getElementById('import-data-btn').onclick = () => document.getElementById('import-file').click();
    document.getElementById('import-file').onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                clubsData = data.clubs || clubsData; noticesData = data.notices || noticesData;
                categoriesData = data.categories || categoriesData;
                saveClubs(); saveNotices(); saveCategories(); 
                alert('데이터를 성공적으로 가져왔습니다.'); location.reload();
            } catch (error) { alert('파일 읽기 오류'); }
        };
        reader.readAsText(file);
    };

    showPage('home');
    await fetchInitialData();
});