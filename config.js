// 配置系统
class ConfigSystem {
    constructor() {
        this.redPieces = ['车', '马', '象', '士', '将', '炮', '兵'];
        this.equippedPieces = this.loadEquippedPieces();
        this.setupEventListeners();
    }

    loadEquippedPieces() {
        const saved = localStorage.getItem('equippedPieces');
        if (saved) {
            const data = JSON.parse(saved);
            // 兼容旧数据格式：true表示界限突破版本
            const converted = {};
            for (const [piece, value] of Object.entries(data)) {
                if (value === true) {
                    converted[piece] = 'boundary'; // 旧格式转换为新格式
                } else {
                    converted[piece] = value; // 新格式：'normal', 'boundary', 'famous'
                }
            }
            return converted;
        }
        return {};
    }

    saveEquippedPieces() {
        localStorage.setItem('equippedPieces', JSON.stringify(this.equippedPieces));
    }

    setupEventListeners() {
        document.getElementById('configBtn').addEventListener('click', () => {
            this.showConfig();
        });

        document.getElementById('closeConfigBtn').addEventListener('click', () => {
            this.hideConfig();
        });

        // 标签切换
        document.querySelectorAll('.config-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                if (e.target.disabled) return;
                this.switchTab(e.target.dataset.tab);
            });
        });
    }

    showConfig() {
        const menu = document.getElementById('mainMenu');
        const container = document.getElementById('configContainer');
        
        // 使用GSAP添加切换动画
        gsap.to(menu, {
            opacity: 0,
            duration: 0.2,
            ease: "power2.in",
            onComplete: () => {
                menu.style.display = 'none';
                container.style.display = 'flex';
                
                // 配置界面进入动画
                gsap.fromTo(container, 
                    { opacity: 0, x: -50 },
                    { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }
                );
            }
        });
        
        this.renderConfig();
    }

    hideConfig() {
        const container = document.getElementById('configContainer');
        const menu = document.getElementById('mainMenu');
        
        // 使用GSAP添加退出动画
        gsap.to(container, {
            opacity: 0,
            x: -50,
            duration: 0.2,
            ease: "power2.in",
            onComplete: () => {
                container.style.display = 'none';
                menu.style.display = 'flex';
                // 菜单进入动画
                gsap.fromTo(menu, 
                    { opacity: 0 },
                    { opacity: 1, duration: 0.3 }
                );
            }
        });
    }

    switchTab(tab) {
        document.querySelectorAll('.config-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.config-panel').forEach(p => p.classList.remove('active'));
        
        document.querySelector(`.config-tab[data-tab="${tab}"]`).classList.add('active');
        document.getElementById(`config${tab.charAt(0).toUpperCase() + tab.slice(1)}Panel`).classList.add('active');
    }

    renderConfig() {
        this.renderRedConfig();
    }

    renderRedConfig() {
        const piecesBar = document.getElementById('configPiecesBar');
        const versionsList = document.getElementById('configVersionsList');
        if (!piecesBar || !versionsList) return;
        
        piecesBar.innerHTML = '';
        versionsList.innerHTML = '';
        
        // 只检查界限突破分类的收集状态
        const collectedPieces = (cardPackSystem && window.cardPackSystem) ? window.cardPackSystem.getCollectedPiecesForCategory('boundary') : [];
        this.selectedPiece = this.selectedPiece || this.redPieces[0]; // 默认选中第一个
        
        // 渲染下方象棋图标栏
        this.redPieces.forEach(piece => {
            const isEquipped = this.equippedPieces[piece] === true;
            const pieceIcon = document.createElement('div');
            pieceIcon.className = `config-piece-icon-btn ${this.selectedPiece === piece ? 'active' : ''}`;
            pieceIcon.dataset.piece = piece;
            
            // 根据是否装备界限突破显示不同图标
            const displayText = isEquipped ? `界${piece}` : piece;
            pieceIcon.innerHTML = `
                <div class="piece-icon-display">${displayText}</div>
                <div class="piece-icon-label">${piece}</div>
            `;
            
            pieceIcon.addEventListener('click', () => {
                this.selectPiece(piece);
            });
            
            piecesBar.appendChild(pieceIcon);
        });
        
        // 渲染上方版本选择区域
        this.renderVersions(this.selectedPiece, collectedPieces);
    }
    
    selectPiece(piece) {
        // 移除之前的选中状态
        document.querySelectorAll('.config-piece-icon-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // 添加新的选中状态
        const btn = document.querySelector(`.config-piece-icon-btn[data-piece="${piece}"]`);
        if (btn) {
            btn.classList.add('active');
            
            // 添加选中动画
            if (typeof gsap !== 'undefined') {
                gsap.fromTo(btn, 
                    { scale: 1 },
                    { scale: 1.1, duration: 0.2, yoyo: true, repeat: 1, ease: "back.out(1.7)" }
                );
            }
        }
        
        this.selectedPiece = piece;
        // 只检查界限突破分类的收集状态
        const collectedPieces = (cardPackSystem && window.cardPackSystem) ? window.cardPackSystem.getCollectedPiecesForCategory('boundary') : [];
        this.renderVersions(piece, collectedPieces);
    }
    
    renderVersions(piece, collectedPieces) {
        const versionsList = document.getElementById('configVersionsList');
        if (!versionsList) return;
        
        versionsList.innerHTML = '';
        
        const hasBoundary = collectedPieces.includes(piece);
        const equippedVersion = this.equippedPieces[piece] || 'normal';
        
        // 检查一将成名版本是否已收集
        const collectedFamous = (cardPackSystem && window.cardPackSystem) ? 
            window.cardPackSystem.getCollectedPiecesForCategory('famous') : [];
        const hasFamous = collectedFamous.includes(piece);
        
        // 技能描述映射
        const skillDescriptions = {
            '车': '移动目标如果存在友方棋子，且移动方向前一格没有棋子，则目标位置的友方棋子被顶出一格',
            '马': '在日字格范围内不会再被限制（不需要检查蹩马腿）',
            '象': '可以过河；过河后无法再回来',
            '士': '可以在米字格范围内前进两格',
            '将': '限定技：当"界·帅"被对将时，可以反击',
            '炮': '可以同时跨过两枚棋子攻击',
            '兵': '过河后，向前移动距离变成两格；如果第一格被敌方棋子挡住，则淘汰该棋子并停止'
        };
        
        // 一将成名技能描述映射
        const famousSkillDescriptions = {
            '车': '友方棋子可以叠加在"sp·车"的棋子上，同时获得"车"的移动方式，当叠加棋子被淘汰时，同时淘汰所有被叠加棋子',
            '马': '友方棋子可以叠加在"sp·马"的棋子上，同时获得"马"的移动方式，当叠加棋子被淘汰时，同时淘汰所有被叠加棋子',
            '象': '友方棋子可以叠加在"sp·相"的棋子上，同时获得"相"的移动方式，当叠加棋子被淘汰时，同时淘汰所有被叠加棋子',
            '士': '当面临"将军"时，"sp·仕"新增一条移动方式：直接与己方"帅"交换位置',
            '将': '当"sp·帅"与其他棋子叠加时，若该叠加棋子被淘汰，则"sp·帅"回到己方米字格范围内指定位置',
            '炮': '"sp·炮"在淘汰一枚棋子后，可以再次移动但无法攻击；若"sp·炮"在一个回合内行动了两次，则下个回合无法行动',
            '兵': '"sp·兵"在过河时，新增一条移动方式：斜向前行动一格'
        };
        
        // 普通版本
        const normalVersion = document.createElement('div');
        normalVersion.className = `config-version-card ${equippedVersion === 'normal' ? 'selected' : ''}`;
        normalVersion.dataset.version = 'normal';
        normalVersion.innerHTML = `
            <div class="version-card-icon">${piece}</div>
            <div class="version-card-name">普通·${piece}</div>
            <div class="version-card-desc">基础版本</div>
            ${equippedVersion === 'normal' ? '<div class="version-card-badge">已装备</div>' : ''}
        `;
        normalVersion.addEventListener('click', () => {
            this.selectVersion(piece, 'normal');
        });
        versionsList.appendChild(normalVersion);
        
        // 界限突破版本
        const boundaryVersion = document.createElement('div');
        boundaryVersion.className = `config-version-card ${equippedVersion === 'boundary' ? 'selected' : ''} ${!hasBoundary ? 'locked' : ''}`;
        boundaryVersion.dataset.version = 'boundary';
        const skillDesc = skillDescriptions[piece] || '拥有全新技能';
        boundaryVersion.innerHTML = `
            <div class="version-card-icon">界${piece}</div>
            <div class="version-card-name">界限突破·${piece}</div>
            <div class="version-card-desc">${hasBoundary ? skillDesc : '未获得'}</div>
            ${equippedVersion === 'boundary' ? '<div class="version-card-badge">已装备</div>' : ''}
            ${!hasBoundary ? '<div class="version-card-lock">🔒</div>' : ''}
        `;
        if (hasBoundary) {
            boundaryVersion.addEventListener('click', () => {
                this.selectVersion(piece, 'boundary');
            });
        }
        versionsList.appendChild(boundaryVersion);
        
        // 一将成名版本
        const famousVersion = document.createElement('div');
        famousVersion.className = `config-version-card ${equippedVersion === 'famous' ? 'selected' : ''} ${!hasFamous ? 'locked' : ''}`;
        famousVersion.dataset.version = 'famous';
        const famousSkillDesc = famousSkillDescriptions[piece] || '拥有特殊技能';
        famousVersion.innerHTML = `
            <div class="version-card-icon">sp·${piece}</div>
            <div class="version-card-name">一将成名·${piece}</div>
            <div class="version-card-desc">${hasFamous ? famousSkillDesc : '未获得'}</div>
            ${equippedVersion === 'famous' ? '<div class="version-card-badge">已装备</div>' : ''}
            ${!hasFamous ? '<div class="version-card-lock">🔒</div>' : ''}
        `;
        if (hasFamous) {
            famousVersion.addEventListener('click', () => {
                this.selectVersion(piece, 'famous');
            });
        }
        versionsList.appendChild(famousVersion);
        
        // 添加版本卡片进入动画
        const cards = versionsList.querySelectorAll('.config-version-card');
        if (cards.length > 0 && typeof gsap !== 'undefined') {
            gsap.fromTo(cards, 
                { opacity: 0, y: 20 },
                { opacity: 1, y: 0, duration: 0.3, stagger: 0.1, ease: "power2.out" }
            );
        }
    }
    
    selectVersion(piece, version) {
        this.equipPiece(piece, version);
        
        // 更新版本卡片选中状态
        document.querySelectorAll('.config-version-card').forEach(card => {
            card.classList.remove('selected');
            const badge = card.querySelector('.version-card-badge');
            if (badge) badge.remove();
        });
        
        const selectedCard = document.querySelector(`.config-version-card[data-version="${version}"]`);
        if (selectedCard && !selectedCard.classList.contains('locked')) {
            selectedCard.classList.add('selected');
            const badge = document.createElement('div');
            badge.className = 'version-card-badge';
            badge.textContent = '已装备';
            selectedCard.appendChild(badge);
            
            // 添加选中动画
            if (typeof gsap !== 'undefined') {
                gsap.fromTo(selectedCard, 
                    { scale: 1 },
                    { scale: 1.05, duration: 0.2, yoyo: true, repeat: 1, ease: "back.out(1.7)" }
                );
            }
        }
        
        // 更新下方图标
        this.updatePieceIcon(piece, version);
    }
    
    updatePieceIcon(piece, version) {
        const iconBtn = document.querySelector(`.config-piece-icon-btn[data-piece="${piece}"]`);
        if (iconBtn && typeof gsap !== 'undefined') {
            let displayText = piece;
            if (version === 'boundary') {
                displayText = `界${piece}`;
            } else if (version === 'famous') {
                displayText = `sp·${piece}`;
            }
            const iconDisplay = iconBtn.querySelector('.piece-icon-display');
            
            if (iconDisplay) {
                // 添加图标更新动画
                gsap.to(iconDisplay, {
                    opacity: 0,
                    scale: 0.8,
                    duration: 0.2,
                    onComplete: () => {
                        iconDisplay.textContent = displayText;
                        gsap.to(iconDisplay, {
                            opacity: 1,
                            scale: 1,
                            duration: 0.3,
                            ease: "back.out(1.7)"
                        });
                    }
                });
            }
        }
    }

    equipPiece(piece, version) {
        if (version === 'normal') {
            delete this.equippedPieces[piece];
        } else {
            this.equippedPieces[piece] = version; // 'boundary' 或 'famous'
        }
        this.saveEquippedPieces();
        
        // 如果游戏正在运行，更新显示
        if (window.game && window.game.renderBoard) {
            window.game.renderBoard();
        }
    }

    isPieceEquipped(piece) {
        // 兼容旧代码：返回是否装备了界限突破版本
        return this.equippedPieces[piece] === 'boundary' || this.equippedPieces[piece] === true;
    }
    
    getPieceVersion(piece) {
        // 获取棋子装备的版本：'normal', 'boundary', 'famous'
        return this.equippedPieces[piece] || 'normal';
    }
}

// 初始化配置系统
let configSystem = null;
document.addEventListener('DOMContentLoaded', () => {
    configSystem = new ConfigSystem();
    window.configSystem = configSystem; // 暴露到全局，供游戏使用
});
