// ====== ตั้งค่า Supabase ======
const SUPABASE_URL = 'https://ybbcvvinznhhrbbguqzs.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InliYmN2dmluem5oaHJiYmd1cXpzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzOTEwNDEsImV4cCI6MjA5Nzk2NzA0MX0.Uprz1V_fHiBNRLQhAFkMHJMJNa-f0MMR004lSWo5u7w';
let supabaseClient = null;

// ====== ข้อมูลจำลองผู้ใช้งาน ======
let LOCAL_USERS = JSON.parse(localStorage.getItem('users_db')) || [
    { username: 'admin', password: 'admin', name: 'ผู้ดูแลระบบ (Admin)', role: 'admin' },
    { username: 'engineer', password: 'engineer', name: 'ทีมช่างซ่อมบำรุง', role: 'engineer' },
    { username: 'user', password: 'user', name: 'พนักงานทั่วไป', role: 'user' }
];

const app = {
    history: ['screen-login'],
    tags: [],
    currentUser: null,
    
    async init() {
        if (window.supabase) {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        } else {
            console.error('Supabase is not loaded.');
        }

        document.getElementById('backBtn').addEventListener('click', () => this.goBack());
        document.getElementById('themeToggleBtn').addEventListener('click', () => this.toggleTheme());
        
        const divSelect = document.getElementById('divisionSelect');
        if (divSelect) {
            divSelect.addEventListener('change', () => this.updateDepartments());
        }

        if (localStorage.getItem('theme') === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.querySelector('#themeToggleBtn i').className = 'fa-solid fa-sun';
        }

        const ssoCheckbox = document.getElementById('ssoReplaceLocal');
        if (ssoCheckbox) {
            ssoCheckbox.checked = localStorage.getItem('ssoReplaceLocal') === 'true';
        }

        // หากมี Session เดิมค้างอยู่
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.setupUserSession();
        }
    },

    loginLocal() {
        const u = document.getElementById('loginUsername').value.trim();
        const p = document.getElementById('loginPassword').value;
        
        if (!u || !p) {
            return this.showToast('กรุณากรอกข้อมูลให้ครบถ้วน');
        }

        const user = LOCAL_USERS.find(x => x.username === u && x.password === p);
        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.setupUserSession();
            this.showToast(`ยินดีต้อนรับ ${user.name}`);
        } else {
            this.showToast('Username หรือ Password ไม่ถูกต้อง!');
        }
    },

    loginSSO() {
        const replaceLocal = localStorage.getItem('ssoReplaceLocal') === 'true';
        if (replaceLocal) {
            console.log("ตั้งค่า: ลบ user local ที่ซ้ำซ้อนออก แล้วเชื่อมต่อ 365 ล้วน");
        }
        
        // Mock SSO Flow
        this.showToast('กำลังเชื่อมต่อ Microsoft 365...');
        setTimeout(() => {
            const mockSsoUser = { username: 'sso_user', name: 'สมชาย (M365)', role: 'user' };
            this.currentUser = mockSsoUser;
            localStorage.setItem('currentUser', JSON.stringify(mockSsoUser));
            this.setupUserSession();
            this.showToast(`เข้าสู่ระบบผ่าน SSO สำเร็จ (${mockSsoUser.name})`);
        }, 1500);
    },

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        document.getElementById('appHeader').style.display = 'none';
        this.navigate('screen-login', '');
        this.history = ['screen-login']; // รีเซ็ต history
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
    },

    openUserModal(username = null) {
        document.getElementById('userModal').style.display = 'flex';
        if (username) {
            const u = LOCAL_USERS.find(x => x.username === username);
            document.getElementById('userModalTitle').innerText = 'แก้ไขผู้ใช้งาน';
            document.getElementById('modalUsername').value = u.username;
            document.getElementById('modalUsername').disabled = true;
            document.getElementById('modalPassword').value = u.password;
            document.getElementById('modalName').value = u.name;
            document.getElementById('modalRole').value = u.role;
        } else {
            document.getElementById('userModalTitle').innerText = 'เพิ่มผู้ใช้งาน';
            document.getElementById('modalUsername').value = '';
            document.getElementById('modalUsername').disabled = false;
            document.getElementById('modalPassword').value = '';
            document.getElementById('modalName').value = '';
            document.getElementById('modalRole').value = 'user';
        }
    },

    closeUserModal() {
        document.getElementById('userModal').style.display = 'none';
    },

    saveUser() {
        const u = document.getElementById('modalUsername').value.trim();
        const p = document.getElementById('modalPassword').value;
        const n = document.getElementById('modalName').value.trim();
        const r = document.getElementById('modalRole').value;

        if(!u || !p || !n) return this.showToast('กรุณากรอกข้อมูลให้ครบ');

        const existingIndex = LOCAL_USERS.findIndex(x => x.username === u);
        if (document.getElementById('modalUsername').disabled) {
            LOCAL_USERS[existingIndex] = { username: u, password: p, name: n, role: r };
            this.showToast('อัปเดตผู้ใช้งานสำเร็จ');
        } else {
            if (existingIndex >= 0) return this.showToast('Username นี้มีอยู่แล้วในระบบ');
            LOCAL_USERS.push({ username: u, password: p, name: n, role: r });
            this.showToast('เพิ่มผู้ใช้งานสำเร็จ');
        }
        localStorage.setItem('users_db', JSON.stringify(LOCAL_USERS));
        this.closeUserModal();
        this.renderLists();
    },

    deleteUser(username) {
        if(username === 'admin') return this.showToast('ไม่อนุญาตให้ลบ Admin หลัก!');
        if(username === this.currentUser.username) return this.showToast('ไม่สามารถลบบัญชีตัวเองที่กำลังใช้งานอยู่ได้!');
        
        if(confirm(`ยืนยันการลบผู้ใช้งาน: ${username} หรือไม่?`)) {
            LOCAL_USERS = LOCAL_USERS.filter(x => x.username !== username);
            localStorage.setItem('users_db', JSON.stringify(LOCAL_USERS));
            this.showToast('ลบผู้ใช้งานสำเร็จ');
            this.renderLists();
        }
    },

    async setupUserSession() {
        // อัปเดต UI 
        document.getElementById('appHeader').style.display = 'flex';
        document.getElementById('userNameDisplay').innerText = this.currentUser.name;
        document.getElementById('userRoleDisplay').innerText = this.currentUser.role;
        document.getElementById('tagReporter').value = this.currentUser.name;

        // วาดเมนูตาม Role
        this.renderMainMenu();

        // ซ่อนหน้า Login แบบแมนนวลป้องกันบัค
        document.getElementById('screen-login').classList.remove('active');

        // ไปหน้า Home
        this.history = []; // Clear
        this.navigate('screen-home', 'ระบบแจ้งซ่อมออนไลน์');
        
        if (supabaseClient) await this.fetchTags();
    },

    renderMainMenu() {
        const grid = document.getElementById('mainMenuGrid');
        const role = this.currentUser.role;
        let html = '';

        // เมนูที่ User และทุกคนเห็นได้
        if (role === 'user' || role === 'admin') {
            html += `
            <button class="menu-card primary" onclick="app.navigate('screen-open-tag', 'เปิดงานซ่อม')">
                <div class="icon-circle"><i class="fa-solid fa-plus"></i></div>
                <span>เปิดงานซ่อม<br><small>(เปิด TAG)</small></span>
            </button>`;
        }

        // เมนูรายการของฉัน (User) หรือ เมนูรายการทั้งหมด (Engineer, Admin)
        const allTagsLabel = role === 'user' ? 'สถานะงานของคุณ' : 'รายการทั้งหมด';
        html += `
        <button class="menu-card" onclick="app.navigate('screen-all-tags', '${allTagsLabel}')">
            <div class="icon-circle"><i class="fa-solid fa-list-check"></i></div>
            <span>${allTagsLabel}</span>
        </button>`;

        // เมนูของช่าง และ Admin
        if (role === 'engineer' || role === 'admin') {
            html += `
            <button class="menu-card secondary" onclick="app.navigate('screen-close-tag', 'ปิดงานซ่อม')">
                <div class="icon-circle"><i class="fa-solid fa-wrench"></i></div>
                <span>ปิดงานซ่อม<br><small>(รับงาน/ปิดงาน)</small></span>
            </button>
            <button class="menu-card" onclick="app.navigate('screen-dashboard', 'Dashboard สถิติ')">
                <div class="icon-circle"><i class="fa-solid fa-chart-pie"></i></div>
                <span>Dashboard</span>
            </button>`;
        }

        // เมนูเฉพาะ Admin
        if (role === 'admin') {
            html += `
            <button class="menu-card" onclick="app.navigate('screen-manage-users', 'จัดการผู้ใช้งาน')" style="border-color:var(--primary);">
                <div class="icon-circle" style="color:var(--primary);"><i class="fa-solid fa-users-gear"></i></div>
                <span>จัดการระบบ<br><small>(Users/Roles)</small></span>
            </button>`;
        }

        grid.innerHTML = html;

        // ซ่อน/แสดง Recent Activity ของ Home ตามสิทธิ์
        const recentSec = document.getElementById('recentActivitySection');
        if (role === 'engineer') {
            recentSec.style.display = 'none'; // ช่างให้ดูหน้า List เป็นหลัก
        } else {
            recentSec.style.display = 'block';
        }
    },

    async fetchTags() {
        if (!supabaseClient) {
            this.renderLists();
            return;
        }
        try {
            const { data, error } = await supabaseClient
                .from('tags')
                .select('*')
                .order('created_at', { ascending: false });
                
            if (error) throw error;
            
            this.tags = data || [];
            this.renderLists();
        } catch (error) {
            console.error('Error fetching tags:', error);
            // ไม่ต้องแจ้งเตือนรบกวนบ่อย
        }
    },

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const icon = document.querySelector('#themeToggleBtn i');
        if (currentTheme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            icon.className = 'fa-solid fa-moon';
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            icon.className = 'fa-solid fa-sun';
        }
    },

    updateDepartments() {
        const departmentsData = {
            "8": [{val: "25", text: "ฝ่ายบริหาร"}],
            "1": [ {val: "16", text: "แผนก LS/SRS"}, {val: "17", text: "แผนกซ่อมบำรุงกลางผลิต"} ],
            "6": [ {val: "24", text: "แผนกควบคุมคุณภาพQC"}, {val: "23", text: "แผนกประกันคุณภาพQA"} ],
            "7": [ {val: "31", text: "การเงิน"}, {val: "26", text: "คอมพิวเตอร์"} ],
            "2": [ {val: "10", text: "แผนกซ่อมบำรุงและปั้มน้ำ"}, {val: "11", text: "แผนกโยธาและสิ่งแวดล้อม"} ],
            "3": [ {val: "19", text: "แผนกไฟฟ้าซ่อมบำรุง"}, {val: "18", text: "แผนกไฟฟ้าผลิต"} ]
        };

        const divSelect = document.getElementById('divisionSelect');
        const deptSelect = document.getElementById('departmentSelect');
        const selectedDiv = divSelect.value;

        deptSelect.innerHTML = '<option value="">เลือกแผนก</option>';
        if (selectedDiv && departmentsData[selectedDiv]) {
            departmentsData[selectedDiv].forEach(dept => {
                const opt = document.createElement('option');
                opt.value = dept.val;
                opt.textContent = dept.text;
                deptSelect.appendChild(opt);
            });
        } else {
            deptSelect.innerHTML = '<option value="">เลือกแผนก (กรุณาเลือกฝ่ายก่อน)</option>';
        }
    },

    navigate(screenId, title) {
        if (this.history.length > 0) {
            const currentId = this.history[this.history.length - 1];
            if (document.getElementById(currentId)) {
                document.getElementById(currentId).classList.remove('active');
            }
        }
        
        document.getElementById(screenId).classList.add('active');
        this.history.push(screenId);
        
        if (screenId !== 'screen-login') {
            document.getElementById('appHeader').style.display = 'flex';
            document.getElementById('headerTitle').innerText = title;
            if (this.history.length > 1) {
                document.getElementById('backBtn').classList.remove('hidden');
            } else {
                document.getElementById('backBtn').classList.add('hidden');
            }
        }
    },

    goBack() {
        if (this.history.length <= 1) return;
        
        const currentId = this.history.pop();
        document.getElementById(currentId).classList.remove('active');
        
        const prevId = this.history[this.history.length - 1];
        document.getElementById(prevId).classList.add('active');
        
        if (prevId === 'screen-home') {
            document.getElementById('headerTitle').innerText = 'ระบบแจ้งซ่อมออนไลน์';
            document.getElementById('backBtn').classList.add('hidden');
        } else {
            const titles = {
                'screen-open-tag': 'เปิดงานซ่อม',
                'screen-close-tag': 'ปิดงานซ่อม',
                'screen-all-tags': this.currentUser?.role === 'user' ? 'สถานะงานของคุณ' : 'รายการ TAG ทั้งหมด',
                'screen-dashboard': 'Dashboard',
                'screen-manage-users': 'จัดการผู้ใช้งาน'
            };
            document.getElementById('headerTitle').innerText = titles[prevId] || 'ระบบแจ้งซ่อมออนไลน์';
        }
    },

    showToast(message) {
        const toast = document.getElementById('toast');
        toast.innerText = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    },

    async mockSubmit() {
        if (!supabaseClient) return this.showToast('ไม่ได้เชื่อมต่อฐานข้อมูล');
        
        const divSelect = document.getElementById('divisionSelect');
        const deptSelect = document.getElementById('departmentSelect');
        const subjectSelect = document.getElementById('subjectSelect');
        const problemDesc = document.getElementById('problemDesc').value;
        
        const newTagNo = `TAG-${Math.floor(1000 + Math.random() * 9000)}`;
        
        const payload = {
            tag_no: newTagNo,
            reporter_name: this.currentUser.name,
            division_id: parseInt(divSelect.value || 0),
            department_id: parseInt(deptSelect.value || 0),
            subject_id: subjectSelect ? parseInt(subjectSelect.value || 1) : 1,
            problem_desc: problemDesc || "-",
            status: 'open'
        };

        try {
            const { error } = await supabaseClient.from('tags').insert([payload]);
            if (error) throw error;
            
            this.showToast('บันทึกข้อมูลเรียบร้อยแล้ว');
            await this.fetchTags();
            setTimeout(() => this.goBack(), 1000);
            
        } catch (error) {
            console.error('Error inserting tag:', error);
            this.showToast('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
        }
    },

    renderLists() {
        const displayTags = this.tags.length > 0 ? this.tags : [];
        
        // กรองตามสิทธิ์
        // User เห็นเฉพาะของตัวเอง, Admin/Engineer เห็นหมด
        const role = this.currentUser?.role;
        const myTags = role === 'user' ? displayTags.filter(t => t.reporter_name === this.currentUser.name) : displayTags;

        const createCard = (tag) => {
            const dateStr = new Date(tag.created_at).toLocaleDateString('th-TH');
            return `
            <div class="tag-card">
                <div class="tag-icon ${tag.status === 'open' ? 'warning' : 'success'}">
                    <i class="fa-solid ${tag.status === 'open' ? 'fa-triangle-exclamation' : 'fa-check'}"></i>
                </div>
                <div class="tag-details">
                    <h4>${tag.tag_no}: ${tag.problem_desc ? tag.problem_desc.substring(0,20)+'...' : 'ไม่มีคำอธิบาย'}</h4>
                    <p>แจ้งโดย: ${tag.reporter_name}</p>
                    <div class="tag-meta">
                        <span>${dateStr}</span>
                        <span class="status-badge ${tag.status === 'open' ? 'status-open' : 'status-closed'}">
                            ${tag.status === 'open' ? 'กำลังซ่อม' : 'ปิดแล้ว'}
                        </span>
                    </div>
                </div>
            </div>
            `;
        };

        // Home Screen
        const recentHtml = myTags.slice(0, 3).map(createCard).join('');
        const recentSec = document.getElementById('recentList');
        if (recentSec) recentSec.innerHTML = recentHtml || '<p style="color:var(--text-muted);font-size:0.9rem;">ไม่มีรายการ</p>';

        // Close Tags (สำหรับช่าง / Admin)
        const openTags = displayTags.filter(t => t.status === 'open');
        const openList = document.getElementById('openTagsList');
        if (openList) openList.innerHTML = openTags.map(createCard).join('') || '<p style="color:var(--text-muted);font-size:0.9rem;text-align:center;">ไม่มีงานที่เปิดอยู่</p>';

        // All Tags
        const allList = document.getElementById('allTagsList');
        if (allList) allList.innerHTML = myTags.map(createCard).join('') || '<p style="color:var(--text-muted);font-size:0.9rem;text-align:center;">ไม่มีข้อมูล</p>';

        // Update Dashboard Stats
        const statOpen = document.getElementById('statOpen');
        const statClosed = document.getElementById('statClosed');
        if (statOpen) statOpen.innerText = openTags.length;
        if (statClosed) statClosed.innerText = displayTags.filter(t => t.status === 'closed').length;

        // Manage Users List (Admin Only)
        if (role === 'admin') {
            const mList = document.getElementById('userManagementList');
            if (mList) {
                mList.innerHTML = LOCAL_USERS.map(u => `
                    <div class="user-card" style="align-items:center;">
                        <div class="profile-pic" style="margin:0;"><i class="fa-solid fa-user"></i></div>
                        <div class="tag-details">
                            <h4 style="margin:0;">${u.name}</h4>
                            <p>Username: ${u.username} | Role: <span class="role-badge" style="margin:0;">${u.role}</span></p>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button onclick="app.openUserModal('${u.username}')" style="background:var(--warning); border:none; width:30px; height:30px; border-radius:5px; color:white; cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="app.deleteUser('${u.username}')" style="background:var(--danger); border:none; width:30px; height:30px; border-radius:5px; color:white; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                `).join('');
            }
        }
    }
};

window.app = app; // Expose to global scope for inline HTML handlers

document.addEventListener('DOMContentLoaded', () => app.init());
