// Loading系统
class LoadingSystem {
    constructor() {
        this.loadingScreen = document.getElementById('loadingScreen');
        this.progressFill = document.getElementById('loadingProgressFill');
        this.progressText = document.getElementById('loadingProgressText');
        this.loadingTips = document.getElementById('loadingTips');
        this.progress = 0;
        this.tips = [
            '正在加载游戏资源...',
            '初始化游戏系统...',
            '加载动画库...',
            '准备游戏界面...',
            '即将完成...'
        ];
        this.currentTipIndex = 0;
    }

    init() {
        // 检查资源加载状态
        this.checkResources();
    }

    checkResources() {
        const resources = [
            { name: 'GSAP', check: () => typeof gsap !== 'undefined' },
            { name: 'Anime.js', check: () => typeof anime !== 'undefined' },
            { name: 'DOM', check: () => document.readyState === 'complete' }
        ];

        let loadedCount = 0;
        const totalResources = resources.length + 3; // 资源 + 初始化步骤

        // 检查CDN资源
        const checkCDN = () => {
            resources.forEach((resource, index) => {
                setTimeout(() => {
                    if (resource.check()) {
                        loadedCount++;
                        this.updateProgress((loadedCount / totalResources) * 100);
                    } else {
                        // 如果CDN资源未加载，等待一下再检查
                        setTimeout(() => {
                            if (resource.check()) {
                                loadedCount++;
                                this.updateProgress((loadedCount / totalResources) * 100);
                            }
                        }, 500);
                    }
                }, index * 200);
            });
        };

        // 开始检查
        this.updateProgress(10);
        this.updateTip(0);
        
        // 等待DOM加载完成
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                loadedCount++;
                this.updateProgress((loadedCount / totalResources) * 100);
                this.updateTip(1);
                checkCDN();
            });
        } else {
            loadedCount++;
            this.updateProgress((loadedCount / totalResources) * 100);
            this.updateTip(1);
            checkCDN();
        }

        // 模拟初始化步骤
        setTimeout(() => {
            loadedCount++;
            this.updateProgress((loadedCount / totalResources) * 100);
            this.updateTip(2);
        }, 800);

        setTimeout(() => {
            loadedCount++;
            this.updateProgress((loadedCount / totalResources) * 100);
            this.updateTip(3);
        }, 1200);

        // 确保至少显示一段时间
        setTimeout(() => {
            this.updateProgress(100);
            this.updateTip(4);
            
            // 延迟一下再隐藏，让用户看到100%
            setTimeout(() => {
                this.hide();
            }, 500);
        }, Math.max(1500, 2000)); // 至少显示2秒
    }

    updateProgress(percentage) {
        this.progress = Math.min(100, Math.max(0, percentage));
        
        if (this.progressFill) {
            this.progressFill.style.width = this.progress + '%';
        }
        
        if (this.progressText) {
            this.progressText.textContent = Math.round(this.progress) + '%';
        }
    }

    updateTip(index) {
        if (this.loadingTips && this.tips[index]) {
            this.currentTipIndex = index;
            this.loadingTips.textContent = this.tips[index];
            
            // 添加淡入淡出效果
            if (typeof gsap !== 'undefined') {
                gsap.fromTo(this.loadingTips, 
                    { opacity: 0 },
                    { opacity: 1, duration: 0.3 }
                );
            }
        }
    }

    hide() {
        if (!this.loadingScreen) return;
        
        // 使用GSAP添加淡出动画
        if (typeof gsap !== 'undefined') {
            gsap.to(this.loadingScreen, {
                opacity: 0,
                duration: 0.5,
                ease: "power2.out",
                onComplete: () => {
                    this.loadingScreen.classList.add('hidden');
                    this.showMainMenu();
                }
            });
        } else {
            this.loadingScreen.classList.add('hidden');
            this.showMainMenu();
        }
    }

    showMainMenu() {
        const mainMenu = document.getElementById('mainMenu');
        if (mainMenu) {
            mainMenu.style.display = 'flex';
            
            // 使用GSAP添加主菜单进入动画
            if (typeof gsap !== 'undefined') {
                gsap.fromTo(mainMenu, 
                    { opacity: 0, scale: 0.95 },
                    { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(1.7)" }
                );
            }
        }
    }
}

// 立即初始化Loading系统
let loadingSystem = null;

// 在页面开始加载时就创建loading
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        loadingSystem = new LoadingSystem();
        loadingSystem.init();
    });
} else {
    // DOM已经加载完成
    loadingSystem = new LoadingSystem();
    loadingSystem.init();
}
