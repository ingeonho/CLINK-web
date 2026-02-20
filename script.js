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

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

document.addEventListener('DOMContentLoaded', async () => {
    // ==================== 설정 ====================
    const ADMIN_EMAILS = ["geonho0827@pess.cnehs.kr"];
    
    // 기본 동아리 데이터 (Firebase가 비어있을 때 사용)
    const defaultClubs = [
        { id: 1, name: "픽셀 마스터", intro: "게임 개발부터 그래픽 디자인까지 디지털 아트를 창조합니다.", tags: ["프로그래밍", "미디어"], category: "프로그래밍", contact: "contact@pixelmaster.com" },
        { id: 2, name: "앙상블", intro: "다양한 악기로 아름다운 하모니를 만드는 기악 합주 동아리입니다.", tags: ["문화", "음악"], category: "문화", contact: "ensemble@school.com" },
        { id: 3, name: "온정", intro: "지역 사회에 따뜻한 도움의 손길을 전하는 봉사 동아리입니다.", tags: ["사회봉사", "친목"], category: "사회봉사", contact: "warmheart@school.com" },
        { id: 4, name: "아르키메데스", intro: "수학적 원리를 탐구하고 실생활의 문제를 논리적으로 해결합니다.", tags: ["학술", "창작"], category: "학술", contact: "archimedes@school.com" },
        { id: 5, name: "스매시", intro: "배드민턴을 통해 체력을 기르고 부원 간의 우정을 쌓습니다.", tags: ["체육", "친목"], category: "체육", contact: "smash@school.com" }
    ];

    let clubsData = [];
    let noticesData = [];
    let userPreferences = JSON.parse(localStorage.getItem('userPreferences')) || {};
    let editingClubId = null;

    // ==================== DOM 요소 선택 ====================
    const views = {
        home: document.getElementById('home-view'),
        search: document.getElementById('search-view'),
        recommend: document.getElementById('recommend-view'),
        notice: document.getElementById('notice-view'),
        admin: document.getElementById('admin-view')
    };

    const menus = {
        home: document.getElementById('menu-home'),
        search: document.getElementById('menu-search'),
        recommend: document.getElementById('menu-recommend'),
        notice: document.getElementById('menu-notice'),
        admin: document.getElementById('menu-admin')
    };

    const modals = {
        login: document.getElementById('login-modal'),
        club: document.getElementById('club-modal'),
        notice: document.getElementById('notice-add-modal'),
        recommend: document.getElementById('recommend-modal')
    };

    const clubResults = document.getElementById('club-results');
    const noticeList = document.getElementById('notice-list');

    // ==================== 데이터 동기화 (Firebase + LocalStorage) ====================
    // 데이터 저장 함수
    function saveClubs() {
        localStorage.setItem('clubsData', JSON.stringify(clubsData));
        set(ref(db, 'clubs'), clubsData).catch(error => console.error("Firebase 동아리 저장 실패:", error));
    }

    function saveNotices() {
        localStorage.setItem('noticesData', JSON.stringify(noticesData));
        set(ref(db, 'notices'), noticesData).catch(error => console.error("Firebase 공고 저장 실패:", error));
    }

    // 서버(Firebase)에서 데이터를 불러오는 비동기 함수
    async function fetchInitialData() {
        try {
            // Firebase에서 동아리 데이터 가져오기
            const clubsSnapshot = await get(ref(db, 'clubs'));
            if (clubsSnapshot.exists()) {
                clubsData = clubsSnapshot.val();
                // 배열 중간에 삭제된 항목(null)이 있을 수 있으므로 필터링
                clubsData = clubsData.filter(club => club !== null); 
            } else {
                clubsData = JSON.parse(localStorage.getItem('clubsData')) || [...defaultClubs];
            }

            // Firebase에서 공고 데이터 가져오기
            const noticesSnapshot = await get(ref(db, 'notices'));
            if (noticesSnapshot.exists()) {
                noticesData = noticesSnapshot.val();
                noticesData = noticesData.filter(notice => notice !== null);
            } else {
                noticesData = JSON.parse(localStorage.getItem('noticesData')) || [];
            }
        } catch (error) {
            console.error("Firebase 데이터 로드 에러 (로컬 데이터로 대체):", error);
            clubsData = JSON.parse(localStorage.getItem('clubsData')) || [...defaultClubs];
            noticesData = JSON.parse(localStorage.getItem('noticesData')) || [];
        }

        // 데이터 로딩 완료 후 화면 그려주기
        renderClubs();
        renderNotices();
        updateAdminDashboard();
    }

    // ==================== 페이지 전환 함수 ====================
    function showPage(pageId) {
        Object.values(views).forEach(v => { if (v) v.style.display = 'none'; });
        Object.values(menus).forEach(m => { if (m) m.classList.remove('active'); });

        const targetView = views[pageId];
        if (targetView) targetView.style.display = 'block';
        if (menus[pageId]) menus[pageId].classList.add('active');
        
        window.scrollTo(0, 0);

        if (pageId === 'search') renderClubs();
        else if (pageId === 'notice') renderNotices();
        else if (pageId === 'admin') updateAdminDashboard();
    }

    // ==================== 동아리 렌더링 ====================
    function renderClubs(filter = '') {
        clubResults.innerHTML = '';
        const term = filter.toLowerCase().trim();
        const filteredClubs = clubsData.filter(club => {
            const searchText = `${club.name} ${club.intro} ${club.tags.join(' ')} ${club.category}`.toLowerCase();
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
            
            card.innerHTML = `
                <div class="card-header">
                    <span class="club-title">${club.name}</span>
                    <i class="fa-solid fa-ellipsis-v delete-btn" style="cursor: pointer; color: #cbd5e1;"></i>
                </div>
                <p class="club-intro">${club.intro}</p>
                <div class="club-tags">
                    ${club.tags.map(tag => `<span class="small-tag">${tag}</span>`).join('')}
                </div>
                ${club.contact ? `<div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px;"><i class="fa-solid fa-envelope"></i> ${club.contact}</div>` : ''}
                <div class="club-actions" style="display: none; margin-top: 15px; padding-top: 15px; border-top: 1px solid #e2e8f0; gap: 10px;">
                    <button class="edit-club-btn" style="flex: 1; padding: 10px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
                        <i class="fa-solid fa-pen-to-square"></i> 수정
                    </button>
                    <button class="delete-club-btn" style="flex: 1; padding: 10px; background: #ef4444; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;">
                        <i class="fa-solid fa-trash-can"></i> 삭제
                    </button>
                </div>
            `;

            clubResults.appendChild(card);

            card.querySelector('.delete-btn').onclick = (e) => {
                e.stopPropagation();
                if (!document.body.classList.contains('admin-active')) return;
                const actionsDiv = card.querySelector('.club-actions');
                document.querySelectorAll('.club-actions').forEach(a => a.style.display = 'none');
                actionsDiv.style.display = 'flex';
            };

            card.querySelector('.edit-club-btn').onclick = (e) => {
                e.stopPropagation();
                openEditModal(club.id);
            };

            card.querySelector('.delete-club-btn').onclick = (e) => {
                e.stopPropagation();
                if (confirm('이 동아리를 삭제할까요?')) {
                    clubsData = clubsData.filter(c => c.id !== club.id);
                    saveClubs();
                    renderClubs(filter);
                }
            };
        });
    }

    // ==================== 모집 공고 렌더링 ====================
    function renderNotices() {
        noticeList.innerHTML = '';
        
        if (noticesData.length === 0) {
            document.getElementById('notice-empty-state').style.display = 'block';
            return;
        }

        document.getElementById('notice-empty-state').style.display = 'none';

        noticesData.forEach((notice, index) => {
            const card = document.createElement('div');
            card.className = 'notice-card';
            card.dataset.noticeId = notice.id;
            card.style.animationDelay = `${index * 0.05}s`;
            
            card.innerHTML = `
                <div style="position: relative;">
                    <i class="notice-delete-btn fa-solid fa-xmark" style="position:absolute; top:-10px; right:-10px; cursor: pointer; font-size: 20px;"></i>
                    <div class="banner-badge" style="background:#eef2ff; color:#4f46e5; margin-bottom:15px; display: inline-block;">모집 중</div>
                    <h3 style="font-weight:800; margin-bottom:10px; color: var(--text);">${notice.clubName}</h3>
                    <p style="color:#e11d48; font-size:14px; font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-calendar"></i> ${notice.period}</p>
                    <p style="color:#64748b; font-size:14px; line-height:1.6; margin-bottom:20px;">${notice.description}</p>
                    <a href="${notice.link || '#'}" target="_blank" style="display:block; text-align:center; padding:12px; background: linear-gradient(135deg, #4f46e5, #7c3aed); border-radius:10px; text-decoration:none; color: white; font-weight:700; transition: all 0.2s;">지원하기</a>
                </div>
            `;

            noticeList.appendChild(card);

            card.querySelector('.notice-delete-btn').onclick = () => {
                if (!document.body.classList.contains('admin-active')) return;
                if (confirm('이 공고를 삭제할까요?')) {
                    noticesData = noticesData.filter(n => n.id !== notice.id);
                    saveNotices();
                    renderNotices();
                }
            };
        });
    }

    // ==================== 동아리 모달 ====================
    function openClubModal() {
        editingClubId = null;
        document.getElementById('club-modal-title').textContent = '새 동아리 등록';
        document.getElementById('club-name').value = '';
        document.getElementById('club-intro').value = '';
        document.getElementById('club-category').value = '';
        document.getElementById('club-tags').value = '';
        document.getElementById('club-contact').value = '';
        modals.club.style.display = 'flex';
    }

    function openEditModal(clubId) {
        editingClubId = clubId;
        const club = clubsData.find(c => c.id === clubId);
        
        if (club) {
            document.getElementById('club-modal-title').textContent = '동아리 수정';
            document.getElementById('club-name').value = club.name;
            document.getElementById('club-intro').value = club.intro;
            document.getElementById('club-category').value = club.category;
            document.getElementById('club-tags').value = club.tags.join(', ');
            document.getElementById('club-contact').value = club.contact || '';
            modals.club.style.display = 'flex';
        }
    }

    document.getElementById('save-club-btn').onclick = () => {
        const name = document.getElementById('club-name').value.trim();
        const intro = document.getElementById('club-intro').value.trim();
        const category = document.getElementById('club-category').value.trim();
        const tagsInput = document.getElementById('club-tags').value.trim();
        const contact = document.getElementById('club-contact').value.trim();
        const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()) : [];

        if (!name || !intro || !category) {
            alert('필수 정보를 모두 입력해주세요.');
            return;
        }

        if (editingClubId) {
            const club = clubsData.find(c => c.id === editingClubId);
            if (club) {
                club.name = name;
                club.intro = intro;
                club.category = category;
                club.tags = tags;
                club.contact = contact;
            }
        } else {
            const newId = Math.max(...(clubsData.length ? clubsData.map(c => c.id) : [0]), 0) + 1;
            clubsData.push({ id: newId, name, intro, category, tags, contact });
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

        if (!clubName || !period) {
            alert('필수 정보를 모두 입력해주세요.');
            return;
        }

        const newId = Math.max(...(noticesData.length ? noticesData.map(n => n.id) : [0]), 0) + 1;
        noticesData.push({ id: newId, clubName, period, description, link, createdAt: new Date().toISOString() });
        
        saveNotices();
        renderNotices();
        modals.notice.style.display = 'none';
        
        document.getElementById('notice-club-name').value = '';
        document.getElementById('notice-period').value = '';
        document.getElementById('notice-desc').value = '';
        document.getElementById('notice-link').value = '';
    };

    // ==================== 구글 OAuth 2.0 로그인 ====================
    function decodeJwtResponse(token) {
        let base64Url = token.split('.')[1];
        let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        let jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    }

    // 전역 스코프에 노출 (모듈 방식에서는 window. 명시 필수)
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
            }
        } else {
            alert("학교 공식 이메일(@pess.cnehs.kr)로만 로그인할 수 있습니다.");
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
            showPage('home');
        }
    };

    // ==================== 로그인 상태 복원 및 구글 로그인 초기화 ====================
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
        }
    }

    // Google API 스크립트가 로드된 후 실행되도록 대기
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
    }, 500); // 라이브러리 로드 대기

    // ==================== 추천 기능 ====================
    function getRecommendedClubs() {
        const interests = Array.from(document.querySelectorAll('.interest-checkbox:checked')).map(cb => cb.value);
        if (interests.length === 0) {
            alert('관심분야를 선택해주세요.');
            return [];
        }
        localStorage.setItem('userPreferences', JSON.stringify({ interests }));
        
        return clubsData.filter(club => {
            return interests.some(interest => 
                club.category.includes(interest) || club.tags.some(tag => tag.includes(interest))
            );
        });
    }

    document.getElementById('get-recommend-btn').onclick = () => {
        const recommended = getRecommendedClubs();
        const resultDiv = document.getElementById('recommend-result');
        const clubsDiv = document.getElementById('recommend-clubs');
        
        if (recommended.length === 0) {
            resultDiv.style.display = 'none';
            alert('해당하는 동아리가 없습니다.');
            return;
        }

        clubsDiv.innerHTML = recommended.map(club => `
            <div style="background: var(--bg); padding: 15px; border-radius: 8px; margin-bottom: 10px; border-left: 3px solid #4f46e5;">
                <div style="font-weight: 700; margin-bottom: 5px;">${club.name}</div>
                <div style="font-size: 13px; color: var(--gray); line-height: 1.5;">${club.intro}</div>
            </div>
        `).join('');
        
        resultDiv.style.display = 'block';
    };

    document.getElementById('start-recommend').onclick = () => modals.recommend.style.display = 'flex';

    // ==================== 모달 제어 ====================
    document.getElementById('open-login-btn').onclick = () => modals.login.style.display = 'flex';
    document.getElementById('close-modal').onclick = () => modals.login.style.display = 'none';
    document.getElementById('admin-notice-add-btn').onclick = () => modals.notice.style.display = 'flex';
    document.getElementById('close-notice-modal').onclick = () => modals.notice.style.display = 'none';
    document.getElementById('admin-club-add-btn').onclick = () => openClubModal();
    document.getElementById('close-club-modal').onclick = () => modals.club.style.display = 'none';
    document.getElementById('close-recommend-modal').onclick = () => modals.recommend.style.display = 'none';

    // ==================== 검색 및 카테고리 기능 ====================
    const handleSearch = (inputEl) => {
        const val = inputEl.value;
        document.getElementById('main-search-input').value = val;
        showPage('search');
        renderClubs(val);
    };

    document.getElementById('home-search-btn').onclick = () => handleSearch(document.getElementById('home-search-input'));
    document.getElementById('home-search-input').onkeypress = (e) => {
        if(e.key === 'Enter') handleSearch(e.target);
    };
    document.getElementById('main-search-input').oninput = (e) => renderClubs(e.target.value);

    document.querySelectorAll('.cat-item').forEach(item => {
        item.onclick = () => {
            const cat = item.getAttribute('data-cat');
            const keyword = (cat === "전체보기") ? "" : cat;
            document.getElementById('main-search-input').value = keyword;
            showPage('search');
            renderClubs(keyword);
        };
    });

    document.querySelectorAll('.filter-tag').forEach(tag => {
        tag.onclick = () => {
            const val = tag.innerText;
            document.getElementById('main-search-input').value = val;
            renderClubs(val);
        };
    });

    // ==================== 메뉴 클릭 ====================
    menus.home.onclick = () => showPage('home');
    menus.search.onclick = () => showPage('search');
    menus.recommend.onclick = () => showPage('recommend');
    menus.notice.onclick = () => showPage('notice');
    menus.admin.onclick = () => showPage('admin');
    document.getElementById('view-recommend-banner').onclick = () => showPage('recommend');

    // ==================== 어둠 모드 ====================
    document.getElementById('theme-toggle').onclick = () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    };
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }

    // ==================== 관리자 대시보드 ====================
    function updateAdminDashboard() {
        document.getElementById('total-clubs').textContent = clubsData.length;
        document.getElementById('total-notices').textContent = noticesData.length;
        const savedName = localStorage.getItem('userName');
        document.getElementById('logged-in-user').textContent = savedName || '-';
    }

    document.getElementById('quick-add-club').onclick = () => openClubModal();
    document.getElementById('quick-add-notice').onclick = () => modals.notice.style.display = 'flex';
    document.getElementById('quick-reset').onclick = () => {
        if (confirm('모든 데이터를 초기화하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            clubsData = [...defaultClubs];
            noticesData = [];
            saveClubs();
            saveNotices();
            updateAdminDashboard();
            alert('데이터가 초기화되었습니다.');
        }
    };

    // ==================== 초기화 및 실행 ====================
    showPage('home'); // 화면 먼저 렌더링
    await fetchInitialData(); // Firebase 서버에서 데이터 불러와서 업데이트
});