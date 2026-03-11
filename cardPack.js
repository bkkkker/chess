// 卡包系统
class CardPackSystem {
    constructor() {
        // 卡包分类
        this.categories = {
            'boundary': {
                name: '界限突破',
                icon: '⚡',
                desc: '获得突破界限的技能',
                pieces: ['车', '马', '象', '士', '将', '炮', '兵'],
                enabled: true
            },
            'famous': {
                name: '一将成名',
                icon: '👑',
                desc: '传奇名将',
                pieces: ['车', '马', '象', '士', '将', '炮', '兵'],
                enabled: true  // 启用一将成名卡包
            }
        };
        this.currentCategory = 'boundary';
        this.collectedPiecesByCategory = this.loadCollectedPieces();
        this.setupEventListeners();
        this.initCategoryTabs();
        this.initCardsDisplay();
        this.updateCollectedCards();
    }

    loadCollectedPieces() {
        // 按分类存储收集的棋子
        const saved = localStorage.getItem('collectedPiecesByCategory');
        if (saved) {
            return JSON.parse(saved);
        }
        // 兼容旧数据：如果有旧的collectedPieces，迁移到boundary分类
        const oldSaved = localStorage.getItem('collectedPieces');
        if (oldSaved) {
            const oldPieces = JSON.parse(oldSaved);
            const newData = {
                'boundary': oldPieces,
                'famous': []
            };
            localStorage.setItem('collectedPiecesByCategory', JSON.stringify(newData));
            localStorage.removeItem('collectedPieces'); // 删除旧数据
            return newData;
        }
        return {
            'boundary': [],
            'famous': []
        };
    }

    saveCollectedPieces() {
        localStorage.setItem('collectedPiecesByCategory', JSON.stringify(this.collectedPiecesByCategory));
    }
    
    getCollectedPieces(categoryKey) {
        return this.collectedPiecesByCategory[categoryKey] || [];
    }
    
    addCollectedPiece(categoryKey, piece) {
        if (!this.collectedPiecesByCategory[categoryKey]) {
            this.collectedPiecesByCategory[categoryKey] = [];
        }
        if (!this.collectedPiecesByCategory[categoryKey].includes(piece)) {
            this.collectedPiecesByCategory[categoryKey].push(piece);
            this.saveCollectedPieces();
        }
    }
    
    isPieceCollected(categoryKey, piece) {
        const collected = this.collectedPiecesByCategory[categoryKey] || [];
        return collected.includes(piece);
    }

    setupEventListeners() {
        const cardPackBtn = document.getElementById('cardPackBtn');
        if (cardPackBtn) {
            cardPackBtn.addEventListener('click', () => {
                this.showCardPack();
            });
        }

        const closeBtn = document.getElementById('closeCardPackBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hideCardPack();
            });
        }

        const drawBtn = document.getElementById('drawCardBtn');
        if (drawBtn) {
            drawBtn.addEventListener('click', () => {
                this.drawCard();
            });
        }

        const closeResultBtn = document.getElementById('closeCardResultBtn');
        if (closeResultBtn) {
            closeResultBtn.addEventListener('click', () => {
                const modal = document.getElementById('cardResultModal');
                const resultText = document.getElementById('cardResultText');
                if (!modal || !resultText) return;
                
                const icon = resultText.querySelector('.card-result-icon');
                const name = resultText.querySelector('.card-result-name');
                const desc = resultText.querySelector('.card-result-desc');
                
                // 使用GSAP创建关闭动画
                if (typeof gsap !== 'undefined') {
                    if (icon && name && desc) {
                        gsap.to([icon, name, desc], {
                            opacity: 0,
                            y: -20,
                            duration: 0.2,
                            ease: "power2.in"
                        });
                    }
                    
                    gsap.to(modal, {
                        opacity: 0,
                        scale: 0.8,
                        duration: 0.2,
                        ease: "power2.in",
                        onComplete: () => {
                            modal.style.display = 'none';
                        }
                    });
                } else {
                    modal.style.display = 'none';
                }
            });
        }
    }
    
    initCategoryTabs() {
        const tabsContainer = document.getElementById('categoryTabs');
        if (!tabsContainer) return;
        
        tabsContainer.innerHTML = '';
        
        Object.keys(this.categories).forEach(categoryKey => {
            const category = this.categories[categoryKey];
            const tab = document.createElement('div');
            const isActive = categoryKey === this.currentCategory;
            const isDisabled = !category.enabled;
            tab.className = `category-tab ${isActive ? 'active' : ''} ${isDisabled ? 'disabled' : ''}`;
            tab.dataset.category = categoryKey;
            tab.innerHTML = `
                <div class="category-tab-icon">${category.icon}</div>
                <div class="category-tab-name">${category.name}</div>
                <div class="category-tab-desc">${category.desc}</div>
                ${isDisabled ? '<div class="category-tab-lock">🔒</div>' : ''}
            `;
            tab.addEventListener('click', () => {
                this.switchCategory(categoryKey);
            });
            tabsContainer.appendChild(tab);
        });
    }
    
    switchCategory(categoryKey) {
        if (!this.categories[categoryKey]) return;
        
        this.currentCategory = categoryKey;
        const category = this.categories[categoryKey];
        
        // 更新标签状态
        document.querySelectorAll('.category-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.category === categoryKey) {
                tab.classList.add('active');
                
                // 添加切换动画
                if (typeof gsap !== 'undefined') {
                    gsap.fromTo(tab, 
                        { scale: 1 },
                        { scale: 1.05, duration: 0.2, yoyo: true, repeat: 1, ease: "back.out(1.7)" }
                    );
                }
            }
        });
        
        // 更新卡包信息
        this.updatePackInfo();
        
        // 更新抽奖按钮状态
        const drawBtn = document.getElementById('drawCardBtn');
        const disabledTip = document.getElementById('drawDisabledTip');
        if (drawBtn && disabledTip) {
            if (category.enabled) {
                drawBtn.disabled = false;
                drawBtn.classList.remove('disabled');
                disabledTip.style.display = 'none';
            } else {
                drawBtn.disabled = true;
                drawBtn.classList.add('disabled');
                disabledTip.style.display = 'block';
            }
        }
        
        // 重新初始化卡片展示
        this.initCardsDisplay();
        this.updateCollectedCards();
    }
    
    updatePackInfo() {
        const category = this.categories[this.currentCategory];
        if (!category) return;
        
        const packNameEl = document.getElementById('packName');
        const packDescEl = document.getElementById('packDesc');
        
        if (packNameEl) packNameEl.textContent = `${category.name}卡包`;
        if (packDescEl) packDescEl.textContent = category.desc;
        
        // 更新进度
        this.updateCardCount();
    }

    showCardPack() {
        const menu = document.getElementById('mainMenu');
        const container = document.getElementById('cardPackContainer');
        
        if (!container) {
            console.error('卡包容器未找到');
            return;
        }
        
        // 初始化分类标签（如果还没有）
        if (!document.querySelector('.category-tab')) {
            this.initCategoryTabs();
        }
        
        // 使用GSAP添加切换动画
        if (typeof gsap !== 'undefined' && menu) {
            gsap.to(menu, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.in",
                onComplete: () => {
                    if (menu) menu.style.display = 'none';
                    container.style.display = 'flex';
                    
                    // 卡包界面进入动画
                    gsap.fromTo(container, 
                        { opacity: 0, scale: 0.9 },
                        { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" }
                    );
                }
            });
        } else {
            if (menu) menu.style.display = 'none';
            container.style.display = 'flex';
        }
        
        this.updatePackInfo();
        this.updateCardCount();
        this.initCardsDisplay();
        this.updateCollectedCards();
        
        // 更新抽奖按钮状态
        const category = this.categories[this.currentCategory];
        const drawBtn = document.getElementById('drawCardBtn');
        const disabledTip = document.getElementById('drawDisabledTip');
        if (drawBtn && disabledTip && category) {
            if (category.enabled) {
                drawBtn.disabled = false;
                drawBtn.classList.remove('disabled');
                disabledTip.style.display = 'none';
            } else {
                drawBtn.disabled = true;
                drawBtn.classList.add('disabled');
                disabledTip.style.display = 'block';
            }
        }
    }

    hideCardPack() {
        const container = document.getElementById('cardPackContainer');
        const menu = document.getElementById('mainMenu');
        
        // 使用GSAP添加退出动画
        gsap.to(container, {
            opacity: 0,
            scale: 0.9,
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

    initCardsDisplay() {
        const display = document.getElementById('cardsDisplay');
        if (!display) return;
        
        display.innerHTML = '';
        
        const category = this.categories[this.currentCategory];
        if (!category) return;
        
        const pieces = category.pieces;
        
        // 创建卡片网格
        pieces.forEach((piece, index) => {
            const card = document.createElement('div');
            card.className = 'draw-card';
            card.dataset.piece = piece;
            const isCollected = this.isPieceCollected(this.currentCategory, piece);
            
            card.innerHTML = `
                <div class="card-front">
                    <div class="card-icon">${piece}</div>
                    <div class="card-name">${category.name}·${piece}</div>
                    ${isCollected ? '<div class="card-badge collected">已拥有</div>' : '<div class="card-badge new">新</div>'}
                </div>
                <div class="card-back">
                    <div class="card-back-icon">?</div>
                </div>
            `;
            
            if (isCollected) {
                card.classList.add('collected');
            }
            
            display.appendChild(card);
        });
        
        // 添加卡片进入动画
        if (typeof gsap !== 'undefined') {
            const cards = display.querySelectorAll('.draw-card');
            gsap.fromTo(cards, 
                { opacity: 0, y: 30, scale: 0.8 },
                { 
                    opacity: 1, 
                    y: 0, 
                    scale: 1, 
                    duration: 0.5, 
                    stagger: 0.05,
                    ease: "back.out(1.7)" 
                }
            );
        }
    }
    
    updateCollectedCards() {
        const collectedList = document.getElementById('collectedList');
        if (!collectedList) return;
        
        const category = this.categories[this.currentCategory];
        if (!category) return;
        
        const collectedInCategory = category.pieces.filter(p => this.isPieceCollected(this.currentCategory, p));
        
        collectedList.innerHTML = '';
        
        if (collectedInCategory.length === 0) {
            collectedList.innerHTML = '<div class="no-collected">暂无收集</div>';
            return;
        }
        
        collectedInCategory.forEach(piece => {
            const item = document.createElement('div');
            item.className = 'collected-item';
            item.innerHTML = `
                <div class="collected-icon">${piece}</div>
                <div class="collected-name">${category.name}·${piece}</div>
            `;
            collectedList.appendChild(item);
        });
    }

    updateCardCount() {
        const category = this.categories[this.currentCategory];
        if (!category) return;
        
        const collectedInCategory = category.pieces.filter(p => this.isPieceCollected(this.currentCategory, p));
        const collectedCount = collectedInCategory.length;
        const totalCount = category.pieces.length;
        
        const collectedCountEl = document.getElementById('collectedCount');
        const totalCountEl = document.getElementById('totalCount');
        const progressFillEl = document.getElementById('progressFill');
        
        if (collectedCountEl) collectedCountEl.textContent = collectedCount;
        if (totalCountEl) totalCountEl.textContent = totalCount;
        if (progressFillEl) {
            const percentage = totalCount > 0 ? (collectedCount / totalCount) * 100 : 0;
            
            // 添加进度条动画
            if (typeof gsap !== 'undefined') {
                gsap.to(progressFillEl, {
                    width: percentage + '%',
                    duration: 0.5,
                    ease: "power2.out"
                });
            } else {
                progressFillEl.style.width = percentage + '%';
            }
        }
    }

    drawCard() {
        const drawBtn = document.getElementById('drawCardBtn');
        if (!drawBtn) return;
        
        const category = this.categories[this.currentCategory];
        if (!category || !category.enabled) {
            return;
        }
        
        drawBtn.disabled = true;
        const btnText = drawBtn.querySelector('.draw-btn-text');
        if (btnText) btnText.textContent = '抽取中...';
        
        // 获取当前分类下未抽取的棋子
        const availablePieces = category.pieces.filter(p => !this.isPieceCollected(this.currentCategory, p));
        
        if (availablePieces.length === 0) {
            alert(`${category.name}卡包的所有棋子都已抽取！`);
            drawBtn.disabled = false;
            if (btnText) btnText.textContent = '抽取卡包';
            return;
        }
        
        // 随机选择一个未抽取的棋子
        const selectedPiece = availablePieces[Math.floor(Math.random() * availablePieces.length)];
        
        // 开始卡片抽取动画
        this.startCardDrawAnimation(selectedPiece);
    }
    
    startCardDrawAnimation(selectedPiece) {
        const display = document.getElementById('cardsDisplay');
        const cards = display.querySelectorAll('.draw-card');
        const category = this.categories[this.currentCategory];
        
        if (!display || !cards.length) return;
        
        // 找到选中的卡片
        let selectedCard = null;
        cards.forEach(card => {
            if (card.dataset.piece === selectedPiece) {
                selectedCard = card;
            }
        });
        
        if (!selectedCard) return;
        
        // 第一阶段：所有卡片翻转动画
        if (typeof gsap !== 'undefined') {
            const tl = gsap.timeline();
            
            // 所有卡片翻转
            tl.to(cards, {
                rotationY: 180,
                duration: 0.6,
                stagger: 0.05,
                ease: "power2.inOut",
                onComplete: () => {
                    // 翻转后显示背面
                    cards.forEach(card => {
                        card.classList.add('flipped');
                    });
                }
            })
            // 随机闪烁效果
            .to(cards, {
                opacity: [0.3, 1],
                duration: 0.3,
                stagger: 0.03,
                repeat: 3,
                yoyo: true,
                ease: "power1.inOut"
            })
            // 选中卡片翻转回来
            .to(selectedCard, {
                rotationY: 0,
                duration: 0.8,
                ease: "back.out(1.7)",
                onStart: () => {
                    selectedCard.classList.remove('flipped');
                    selectedCard.classList.add('selected');
                }
            })
            // 选中卡片放大和发光效果
            .to(selectedCard, {
                scale: 1.2,
                z: 50,
                duration: 0.5,
                ease: "power2.out"
            }, "-=0.3")
            // 其他卡片淡出
            .to(cards, {
                opacity: 0.3,
                scale: 0.9,
                duration: 0.4,
                ease: "power2.in"
            }, "-=0.5")
            // 选中卡片继续动画
            .to(selectedCard, {
                scale: 1.1,
                rotation: [0, -5, 5, -5, 0],
                duration: 0.6,
                ease: "elastic.out(1, 0.5)"
            })
            .call(() => {
                // 添加粒子效果
                this.createCardParticleEffect(selectedCard);
                
                // 显示结果
                setTimeout(() => {
                    this.showCardResult(selectedPiece);
                    
                    // 重置动画
                    gsap.to(cards, {
                        opacity: 1,
                        scale: 1,
                        rotationY: 0,
                        duration: 0.3,
                        ease: "power2.out"
                    });
                    
                    cards.forEach(card => {
                        card.classList.remove('flipped', 'selected');
                    });
                    
                    // 更新显示
                    this.initCardsDisplay();
                    this.updateCollectedCards();
                    
                    const drawBtn = document.getElementById('drawCardBtn');
                    if (drawBtn) {
                        drawBtn.disabled = false;
                        const btnText = drawBtn.querySelector('.draw-btn-text');
                        if (btnText) btnText.textContent = '抽取卡包';
                    }
                }, 1000);
            });
        } else {
            // 降级处理：直接显示结果
            this.showCardResult(selectedPiece);
            this.initCardsDisplay();
            this.updateCollectedCards();
            
            const drawBtn = document.getElementById('drawCardBtn');
            if (drawBtn) {
                drawBtn.disabled = false;
                const btnText = drawBtn.querySelector('.draw-btn-text');
                if (btnText) btnText.textContent = '抽取卡包';
            }
        }
    }
    
    createCardParticleEffect(card) {
        if (typeof anime === 'undefined') return;
        
        const rect = card.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // 创建粒子
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.style.position = 'fixed';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            particle.style.width = '8px';
            particle.style.height = '8px';
            particle.style.background = '#ffd700';
            particle.style.borderRadius = '50%';
            particle.style.pointerEvents = 'none';
            particle.style.zIndex = '9999';
            particle.style.boxShadow = '0 0 10px #ffd700';
            document.body.appendChild(particle);
            
            anime({
                targets: particle,
                translateX: () => anime.random(-150, 150),
                translateY: () => anime.random(-150, 150),
                scale: [1, 0],
                opacity: [1, 0],
                duration: anime.random(800, 1200),
                easing: 'easeOutExpo',
                complete: () => particle.remove()
            });
        }
    }


    showCardResult(piece) {
        // 添加到已收集列表（按分类）
        this.addCollectedPiece(this.currentCategory, piece);
        this.updateCardCount();
        
        const category = this.categories[this.currentCategory];
        const categoryName = category ? category.name : '界限突破';
        
        // 显示结果弹窗
        const modal = document.getElementById('cardResultModal');
        const resultText = document.getElementById('cardResultText');
        if (!modal || !resultText) return;
        
        resultText.innerHTML = `
            <div class="card-result-icon">${piece}</div>
            <div class="card-result-name">${categoryName}·${piece}</div>
            <div class="card-result-desc">恭喜获得新棋子！</div>
        `;
        modal.style.display = 'flex';
        
        // 使用GSAP创建弹窗动画
        const icon = resultText.querySelector('.card-result-icon');
        const name = resultText.querySelector('.card-result-name');
        const desc = resultText.querySelector('.card-result-desc');
        
        // 重置初始状态
        gsap.set([icon, name, desc], { opacity: 0, y: 20 });
        gsap.set(modal, { opacity: 0, scale: 0.8 });
        
        // 弹窗进入动画
        gsap.to(modal, {
            opacity: 1,
            scale: 1,
            duration: 0.3,
            ease: "back.out(1.7)"
        });
        
        // 内容依次出现
        gsap.to(icon, {
            opacity: 1,
            y: 0,
            scale: 1.2,
            duration: 0.4,
            delay: 0.2,
            ease: "back.out(1.7)"
        });
        
        gsap.to(icon, {
            scale: 1,
            duration: 0.2,
            delay: 0.6
        });
        
        gsap.to(name, {
            opacity: 1,
            y: 0,
            duration: 0.3,
            delay: 0.4,
            ease: "power2.out"
        });
        
        gsap.to(desc, {
            opacity: 1,
            y: 0,
            duration: 0.3,
            delay: 0.6,
            ease: "power2.out"
        });
        
        // 更新转盘显示
        this.initCardsDisplay();
        this.updateCollectedCards();
    }

    getCollectedPieces(categoryKey = null) {
        // 兼容旧代码：如果没有指定分类，返回所有收集的棋子（用于配置界面）
        if (categoryKey === null) {
            // 返回所有分类的收集列表（用于配置界面检查是否有界限突破版本）
            const allPieces = [];
            Object.values(this.collectedPiecesByCategory).forEach(pieces => {
                pieces.forEach(piece => {
                    if (!allPieces.includes(piece)) {
                        allPieces.push(piece);
                    }
                });
            });
            return allPieces;
        }
        return this.getCollectedPieces(categoryKey);
    }
    
    getCollectedPiecesForCategory(categoryKey) {
        return this.collectedPiecesByCategory[categoryKey] || [];
    }
}

// 初始化卡包系统
let cardPackSystem = null;
document.addEventListener('DOMContentLoaded', () => {
    cardPackSystem = new CardPackSystem();
    window.cardPackSystem = cardPackSystem; // 暴露到全局
});
