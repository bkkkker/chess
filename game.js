// 象棋游戏主逻辑
class ChessGame {
    constructor(gameMode = 'twoPlayer') {
        this.board = Array(10).fill(null).map(() => Array(9).fill(null));
        this.currentPlayer = 'red'; // 'red' 或 'black'
        this.selectedPiece = null;
        this.gameOver = false;
        this.gameMode = gameMode; // 'singlePlayer' 或 'twoPlayer'
        this.capturedPieces = {
            red: [],
            black: []
        };
        // 叠加关系：key是sp·车的位置(row,col)，value是叠加在该车上的棋子列表
        this.stackedPiecesMap = new Map(); // Map<string, Array<Piece>>
        // 下车模式
        this.dismountMode = {
            active: false,
            carrierRow: null,
            carrierCol: null
        };
        // 技能系统
        this.skillSystem = new SkillSystem(this);
        this.initBoard();
        this.renderBoard();
        this.setupEventListeners();
        this.updateCapturedPiecesDisplay();
    }

    initBoard() {
        // 初始化棋盘 - 红方（下方，0-4行）
        const redPieces = [
            { type: '车', row: 9, col: 0 },
            { type: '马', row: 9, col: 1 },
            { type: '象', row: 9, col: 2 },
            { type: '士', row: 9, col: 3 },
            { type: '将', row: 9, col: 4 },
            { type: '士', row: 9, col: 5 },
            { type: '象', row: 9, col: 6 },
            { type: '马', row: 9, col: 7 },
            { type: '车', row: 9, col: 8 },
            { type: '炮', row: 7, col: 1 },
            { type: '炮', row: 7, col: 7 },
            { type: '兵', row: 6, col: 0 },
            { type: '兵', row: 6, col: 2 },
            { type: '兵', row: 6, col: 4 },
            { type: '兵', row: 6, col: 6 },
            { type: '兵', row: 6, col: 8 }
        ];

        // 黑方（上方，5-9行）
        const blackPieces = [
            { type: '车', row: 0, col: 0 },
            { type: '马', row: 0, col: 1 },
            { type: '象', row: 0, col: 2 },
            { type: '士', row: 0, col: 3 },
            { type: '将', row: 0, col: 4 },
            { type: '士', row: 0, col: 5 },
            { type: '象', row: 0, col: 6 },
            { type: '马', row: 0, col: 7 },
            { type: '车', row: 0, col: 8 },
            { type: '炮', row: 2, col: 1 },
            { type: '炮', row: 2, col: 7 },
            { type: '兵', row: 3, col: 0 },
            { type: '兵', row: 3, col: 2 },
            { type: '兵', row: 3, col: 4 },
            { type: '兵', row: 3, col: 6 },
            { type: '兵', row: 3, col: 8 }
        ];

        redPieces.forEach(piece => {
            // 检查装备的版本
            let isBoundaryBreak = false;
            let isFamousGeneral = false;
            if (window.configSystem) {
                const version = window.configSystem.getPieceVersion(piece.type);
                isBoundaryBreak = version === 'boundary';
                isFamousGeneral = version === 'famous';
            }
            this.board[piece.row][piece.col] = PieceFactory.createPiece(piece.type, 'red', piece.row, piece.col, isBoundaryBreak, isFamousGeneral);
        });

        blackPieces.forEach(piece => {
            this.board[piece.row][piece.col] = PieceFactory.createPiece(piece.type, 'black', piece.row, piece.col, false);
        });
    }

    renderBoard() {
        const boardElement = document.getElementById('gameBoard');
        boardElement.innerHTML = '';

        // 绘制棋盘线条
        this.drawBoardLines(boardElement);

        // 绘制棋子和交叉点（棋子放在线的交叉点上）
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 9; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                // 棋子放在交叉点上，需要减去棋子半径（25px）来居中
                cell.style.left = `${col * 60 - 25}px`;
                cell.style.top = `${row * 60 - 25}px`;

                const piece = this.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = `piece ${piece.color} piece-${piece.type}`;
                    pieceElement.textContent = piece.type;
                    pieceElement.dataset.pieceType = piece.type;
                    
                    // 检查装备的版本（仅红方）
                    // 黑方棋子不显示任何标记（包括has-skills和boundary-mark）
                    if (piece.color === 'red' && window.configSystem) {
                        const version = window.configSystem.getPieceVersion(piece.type);
                        if (version === 'boundary') {
                            // 红方装备了界限突破，添加has-skills和boundary-mark
                            if (piece.skills && piece.skills.length > 1) {
                                pieceElement.classList.add('has-skills');
                            }
                            const boundaryMark = document.createElement('div');
                            boundaryMark.className = 'boundary-mark';
                            boundaryMark.textContent = '界';
                            pieceElement.appendChild(boundaryMark);
                            pieceElement.classList.add('has-boundary');
                        } else if (version === 'famous') {
                            // 红方装备了一将成名，添加标记
                            if (piece.skills && piece.skills.length > 0) {
                                pieceElement.classList.add('has-skills');
                            }
                            const famousMark = document.createElement('div');
                            famousMark.className = 'boundary-mark';
                            famousMark.textContent = 'sp';
                            pieceElement.appendChild(famousMark);
                            pieceElement.classList.add('has-boundary');
                        }
                    } else if (piece.color === 'black') {
                        // 确保黑方棋子不显示任何标记
                        pieceElement.classList.remove('has-skills', 'has-boundary');
                        // 移除可能存在的标记
                        const existingMark = pieceElement.querySelector('.boundary-mark');
                        if (existingMark) {
                            existingMark.remove();
                        }
                    }
                    
                    cell.appendChild(pieceElement);
                    
                    // sp·载具叠加显示：显示叠加在载具上的棋子（sp·车 / sp·马 / sp·相）
                    if (piece.isFamousGeneral && ['车', '马', '象'].includes(piece.type)) {
                        const stackKey = this.getStackKey(row, col);
                        const stackedPieces = this.stackedPiecesMap.get(stackKey);
                        if (stackedPieces && stackedPieces.length > 0) {
                            // 显示叠加棋子的小标签（最多3个）
                            const chips = document.createElement('div');
                            chips.className = 'stack-chips';
                            const preview = stackedPieces.slice(-1); // 车上最多 1 人
                            for (const p of preview) {
                                const chip = document.createElement('div');
                                chip.className = 'stack-chip';
                                chip.textContent = p.type;
                                chips.appendChild(chip);
                            }
                            cell.appendChild(chips);

                            // 显示叠加数量标记
                            const stackCount = document.createElement('div');
                            stackCount.className = 'stack-count';
                            stackCount.textContent = `+${stackedPieces.length}`;
                            stackCount.style.cssText = `
                                position: absolute;
                                top: -8px;
                                right: -8px;
                                background: rgba(255, 215, 0, 0.9);
                                color: #000;
                                border-radius: 50%;
                                width: 20px;
                                height: 20px;
                                font-size: 10px;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                font-weight: bold;
                                border: 2px solid #fff;
                                z-index: 10;
                            `;
                            cell.appendChild(stackCount);
                        }
                    }
                }

                boardElement.appendChild(cell);
            }
        }

        this.updateCurrentPlayer();
        this.updateGameModeText();
    }

    drawBoardLines(container) {
        const canvas = document.createElement('canvas');
        // 9列10行，每格60px
        // 宽度：8个间隔 * 60 = 480px（9个交叉点）
        // 高度：9个间隔 * 60 = 540px（10个交叉点）
        canvas.width = 480;
        canvas.height = 540;
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '-2px';  // 向左移动2px
        canvas.style.width = '480px';
        canvas.style.height = '540px';
        canvas.style.pointerEvents = 'none';
        canvas.style.zIndex = '1';
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        // 横线（10条横线，对应10行）
        for (let i = 0; i < 10; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * 60);
            ctx.lineTo(480, i * 60);
            ctx.stroke();
        }

        // 竖线（9条竖线，对应9列）
        // 河界在第4行和第5行之间（索引4和5之间，即y=240到y=300之间）
        for (let i = 0; i < 9; i++) {
            ctx.beginPath();
            // 上半部分（黑方，0-4行）
            if (i === 0 || i === 8) {
                // 边线贯穿整个上半部分
                ctx.moveTo(i * 60, 0);
                ctx.lineTo(i * 60, 300);
            } else {
                // 中间竖线只到河界（第4行）
                ctx.moveTo(i * 60, 0);
                ctx.lineTo(i * 60, 240);
            }
            ctx.stroke();
            
            // 下半部分（红方，5-9行）
            ctx.beginPath();
            if (i === 0 || i === 8) {
                // 边线贯穿整个下半部分
                ctx.moveTo(i * 60, 300);
                ctx.lineTo(i * 60, 540);
            } else {
                // 中间竖线从河界开始（第5行）
                ctx.moveTo(i * 60, 300);
                ctx.lineTo(i * 60, 540);
            }
            ctx.stroke();
        }

        // 九宫格斜线 - 上方（黑方，第0-2行，第3-5列）
        // 九宫格是3x3的交叉点区域，对应第0-2行（索引0-2），第3-5列（索引3-5）
        // 四个角的交叉点坐标：
        // 左上角：(3*60, 0*60) = (180, 0) - 第3列第0行
        // 右上角：(6*60, 0*60) = (360, 0) - 第6列第0行（注意：第5列索引是4，第6列索引是5，但坐标是5*60=300，这里应该是6列即索引5，坐标300）
        // 等等，重新计算：第3-5列，索引是3,4,5，坐标是180,240,300
        // 所以右上角应该是：(5*60, 0*60) = (300, 0)
        // 左下角：(3*60, 2*60) = (180, 120)
        // 右下角：(5*60, 2*60) = (300, 120)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(180, 0);    // 左上角（第3列第0行）
        ctx.lineTo(300, 120);  // 右下角（第5列第2行）
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(300, 0);    // 右上角（第5列第0行）
        ctx.lineTo(180, 120);  // 左下角（第3列第2行）
        ctx.stroke();

        // 九宫格斜线 - 下方（红方，第7-9行，第3-5列）
        // 红方九宫格：第7-9行（索引7-9），第3-5列（索引3-5）
        // 四个角的交叉点坐标：
        // 左上角：(3*60, 7*60) = (180, 420) - 第3列第7行
        // 右上角：(5*60, 7*60) = (300, 420) - 第5列第7行
        // 左下角：(3*60, 9*60) = (180, 540) - 第3列第9行
        // 右下角：(5*60, 9*60) = (300, 540) - 第5列第9行
        ctx.beginPath();
        ctx.moveTo(180, 420);  // 左上角（第3列第7行）
        ctx.lineTo(300, 540);  // 右下角（第5列第9行）
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(300, 420);  // 右上角（第5列第7行）
        ctx.lineTo(180, 540);  // 左下角（第3列第9行）
        ctx.stroke();
        
        // 炮位标记（L形）- 黑方
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        // 第2列，第2行（从0开始）
        this.drawCannonMark(ctx, 1 * 60, 2 * 60);
        // 第8列，第2行
        this.drawCannonMark(ctx, 7 * 60, 2 * 60);
        
        // 炮位标记（L形）- 红方
        // 第2列，第7行
        this.drawCannonMark(ctx, 1 * 60, 7 * 60);
        // 第8列，第7行
        this.drawCannonMark(ctx, 7 * 60, 7 * 60);
        
        // 兵位标记（L形）- 黑方（第3行，第0,2,4,6,8列）
        for (let col of [0, 2, 4, 6, 8]) {
            this.drawPawnMark(ctx, col * 60, 3 * 60);
        }
        
        // 兵位标记（L形）- 红方（第6行，第0,2,4,6,8列）
        for (let col of [0, 2, 4, 6, 8]) {
            this.drawPawnMark(ctx, col * 60, 6 * 60);
        }
        
        // 恢复默认颜色
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        container.appendChild(canvas);
    }

    drawCannonMark(ctx, x, y) {
        // 绘制L形标记（炮位）
        ctx.beginPath();
        // 左上角
        ctx.moveTo(x - 8, y - 8);
        ctx.lineTo(x - 8, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 右上角
        ctx.beginPath();
        ctx.moveTo(x + 8, y - 8);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 左下角
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 8);
        ctx.lineTo(x - 8, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 右下角
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 8);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y);
        ctx.stroke();
    }

    drawPawnMark(ctx, x, y) {
        // 绘制L形标记（兵位）
        ctx.beginPath();
        // 左上角
        ctx.moveTo(x - 6, y - 6);
        ctx.lineTo(x - 6, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 右上角
        ctx.beginPath();
        ctx.moveTo(x + 6, y - 6);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 左下角
        ctx.beginPath();
        ctx.moveTo(x - 6, y + 6);
        ctx.lineTo(x - 6, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        // 右下角
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y);
        ctx.stroke();
    }

    setupEventListeners() {
        document.getElementById('gameBoard').addEventListener('click', (e) => {
            if (this.gameOver) return;
            
            // 单人模式下，黑方（AI）回合时不允许点击
            if (this.gameMode === 'singlePlayer' && this.currentPlayer === 'black') {
                return;
            }

            const cell = e.target.closest('.cell');
            if (!cell) return;

            const row = parseInt(cell.dataset.row);
            const col = parseInt(cell.dataset.col);
            this.handleCellClick(row, col);
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetGame();
        });

        document.getElementById('backToMenuBtn').addEventListener('click', () => {
            this.backToMenu();
        });

        // 技能按钮事件由SkillSystem管理
        // 游戏结束弹窗按钮事件（在showGameOverModal中动态绑定）
    }

    handleCellClick(row, col) {
        const piece = this.board[row][col];

        // 下车模式：只能选择落点
        if (this.dismountMode.active) {
            this.handleDismountClick(row, col);
            return;
        }

        if (this.selectedPiece) {
            const [selectedRow, selectedCol] = this.selectedPiece;
            if (selectedRow === row && selectedCol === col) {
                // 取消选择
                this.clearSelection();
                return;
            }

            // 尝试移动
            if (this.isValidMove(selectedRow, selectedCol, row, col)) {
                const targetPiece = this.board[row][col];
                const isKingCapture = targetPiece && targetPiece.type === '将';
                
                this.movePiece(selectedRow, selectedCol, row, col);
                this.clearSelection();
                
                // 如果吃掉了将/帅，movePiece已经处理了游戏结束，不需要继续
                if (this.gameOver) {
                    return;
                }
                
                this.switchPlayer();
                this.checkGameStatus();
                
                // 单人模式下，如果是AI回合，延迟执行AI移动
                if (this.gameMode === 'singlePlayer' && this.currentPlayer === 'black' && !this.gameOver) {
                    setTimeout(() => this.makeAIMove(), 500);
                }
            } else {
                // 无效移动，选择新棋子
                if (piece && piece.color === this.currentPlayer) {
                    // 先清除之前的选择和移动提示
                    this.clearSelection();
                    this.selectPiece(row, col);
                } else {
                    this.clearSelection();
                }
            }
        } else {
            // 选择棋子
            if (piece && piece.color === this.currentPlayer) {
                // 先清除之前的选择和移动提示
                this.clearSelection();
                this.selectPiece(row, col);
            }
        }
    }

    selectPiece(row, col) {
        this.selectedPiece = [row, col];
        const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.classList.add('selected');
            
            // 使用GSAP添加选中动画
            const pieceElement = cell.querySelector('.piece');
            if (pieceElement) {
                gsap.to(pieceElement, {
                    scale: 1.15,
                    duration: 0.2,
                    ease: "back.out(1.7)",
                    yoyo: true,
                    repeat: 1
                });
            }
        }
        this.highlightCell(row, col, 'selected');
        this.showPossibleMoves(row, col);
        this.updateSkillPanel();
    }

    clearSelection() {
        this.selectedPiece = null;
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('selected', 'possible-move', 'dismount-move');
        });
        this.exitDismountMode(false);
        this.updateSkillPanel();
    }

    highlightCell(row, col, className) {
        const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.classList.add(className);
        }
    }

    showPossibleMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return;

        // 下车模式时不显示普通走法
        if (this.dismountMode.active) return;

        // 标准移动提示
        for (let r = 0; r < 10; r++) {
            for (let c = 0; c < 9; c++) {
                if (this.isValidMove(row, col, r, c)) {
                    this.highlightCell(r, c, 'possible-move');
                }
            }
        }
    }

    isValidMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        if (!piece) return false;

        const targetPiece = this.board[toRow][toCol];

        // sp·载具叠加机制（sp·车 / sp·马 / sp·相）：
        // 友方“非载具、非sp·仕”棋子可以在 1 格范围内直接叠加（不吃子）
        if (targetPiece && targetPiece.isFamousGeneral && ['车', '马', '象'].includes(targetPiece.type) &&
            targetPiece.color === piece.color && piece !== targetPiece &&
            // 车 / 马 / 相 不能互相叠加，sp·仕也不能上车/马/相
            !(piece.isFamousGeneral && (['车', '马', '象', '士'].includes(piece.type)))) {
            // 限制：只能在车的一格范围内（相邻8格）才能上车
            const rowDiff = Math.abs(toRow - fromRow);
            const colDiff = Math.abs(toCol - fromCol);
            if (rowDiff > 1 || colDiff > 1 || (rowDiff === 0 && colDiff === 0)) {
                return false;
            }

            // 限制：车上最多只能有 1 个叠加棋子
            const key = this.getStackKey(toRow, toCol);
            const stacked = this.stackedPiecesMap.get(key) || [];
            if (stacked.length >= 1) return false;

            // 允许上车（不需要检查原棋子移动规则，因为只要相邻即可）
            return true;
        }

        // 不能吃自己的棋子（界车例外：允许落在友方棋子上，由Rook自身规则决定是否可“顶出”）
        if (targetPiece && targetPiece.color === piece.color) {
            const isBoundaryRook = piece.type === '车' && piece.isBoundaryBreak === true;
            if (!isBoundaryRook) {
                return false;
            }
            // 界车走到友方棋子格子的合法性由 Rook.isValidMove 自己判断
        }

        // 使用棋子的isValidMove方法
        return piece.isValidMove(this.board, fromRow, fromCol, toRow, toCol);
    }
    
    // 获取sp·车的位置key
    getStackKey(row, col) {
        return `${row},${col}`;
    }

    updateSkillPanel() {
        if (this.skillSystem) {
            this.skillSystem.update(this.selectedPiece);
        }
    }

    clearMoveHintsOnly() {
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('possible-move');
        });
    }

    enterDismountMode(carrierRow, carrierCol) {
        const piece = this.board[carrierRow][carrierCol];
        if (!piece || !piece.isFamousGeneral || !['车', '马', '象'].includes(piece.type)) return;
        const key = this.getStackKey(carrierRow, carrierCol);
        const stacked = this.stackedPiecesMap.get(key) || [];
        if (stacked.length === 0) return;

        this.dismountMode.active = true;
        this.dismountMode.carrierRow = carrierRow;
        this.dismountMode.carrierCol = carrierCol;

        // 清掉普通移动提示，只显示下车落点
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('possible-move');
            cell.classList.remove('dismount-move');
        });

        // 高亮载具周围一圈（8方向）空位
        const dirs = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],           [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];
        for (const [dr, dc] of dirs) {
            const r = carrierRow + dr;
            const c = carrierCol + dc;
            if (r < 0 || r > 9 || c < 0 || c > 8) continue;
            if (this.board[r][c] !== null) continue; // 周围有棋子则不能下车
            this.highlightCell(r, c, 'dismount-move');
        }

        this.updateSkillPanel();
    }

    exitDismountMode(clearHint = true) {
        if (!this.dismountMode.active) return;
        this.dismountMode.active = false;
        this.dismountMode.carrierRow = null;
        this.dismountMode.carrierCol = null;
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('dismount-move');
        });
        this.updateSkillPanel();
    }

    handleDismountClick(row, col) {
        const carrierRow = this.dismountMode.carrierRow;
        const carrierCol = this.dismountMode.carrierCol;
        if (carrierRow === null || carrierCol === null) return;

        const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (!cell || !cell.classList.contains('dismount-move')) {
            // 点击了无效位置，保持模式
            return;
        }

        // 取出栈顶棋子（后进先出）
        const key = this.getStackKey(carrierRow, carrierCol);
        const stacked = this.stackedPiecesMap.get(key) || [];
        if (stacked.length === 0) {
            this.exitDismountMode();
            return;
        }
        const pieceToPlace = stacked.pop();
        if (stacked.length === 0) {
            this.stackedPiecesMap.delete(key);
        } else {
            this.stackedPiecesMap.set(key, stacked);
        }

        // 落子：只能到空位（已由高亮保证），且不能吃子
        this.board[row][col] = pieceToPlace;
        pieceToPlace.row = row;
        pieceToPlace.col = col;

        // 下车结束回合
        this.exitDismountMode(false);
        this.clearSelection();
        this.renderBoard();

        this.switchPlayer();
        this.checkGameStatus();
        if (this.gameMode === 'singlePlayer' && this.currentPlayer === 'black' && !this.gameOver) {
            setTimeout(() => this.makeAIMove(), 500);
        }
    }


    findKing(color) {
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 9; col++) {
                const piece = this.board[row][col];
                if (piece && piece.type === '将' && piece.color === color) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    // 获取选中棋子的技能列表
    getSelectedPieceSkills() {
        if (!this.selectedPiece) return [];
        const [row, col] = this.selectedPiece;
        const piece = this.board[row][col];
        return piece ? piece.getSkills() : [];
    }

    movePiece(fromRow, fromCol, toRow, toCol) {
        const targetPiece = this.board[toRow][toCol];
        const movingPiece = this.board[fromRow][fromCol];
        
        // sp·载具叠加机制（sp·车 / sp·马 / sp·相）：友方“非载具、非sp·仕”棋子移动到载具位置进行叠加
        if (targetPiece && targetPiece.isFamousGeneral && ['车', '马', '象'].includes(targetPiece.type) && 
            targetPiece.color === movingPiece.color && movingPiece !== targetPiece &&
            !(movingPiece.isFamousGeneral && (['车', '马', '象', '士'].includes(movingPiece.type)))) {
            // 只能在车的一格范围内上车
            const rowDiff = Math.abs(toRow - fromRow);
            const colDiff = Math.abs(toCol - fromCol);
            if (rowDiff > 1 || colDiff > 1 || (rowDiff === 0 && colDiff === 0)) {
                return;
            }

            // 限制：车上最多只能有 1 个叠加棋子
            const stackKey = this.getStackKey(toRow, toCol);
            const stackedExisting = this.stackedPiecesMap.get(stackKey) || [];
            if (stackedExisting.length >= 1) {
                // 车上已有人，不能再上车
                return;
            }

            // 进行叠加
            if (!this.stackedPiecesMap.has(stackKey)) {
                this.stackedPiecesMap.set(stackKey, []);
            }
            this.stackedPiecesMap.get(stackKey).push(movingPiece);
            
            // 从原位置移除棋子
            this.board[fromRow][fromCol] = null;
            
            // 更新棋子位置（逻辑上叠加到车上）
            movingPiece.row = toRow;
            movingPiece.col = toCol;
            
            // 渲染棋盘
            this.renderBoard();
            return;
        }
        
        // 界限突破兵：检查第一格是否有敌方棋子
        if (movingPiece.isBoundaryBreak && movingPiece.type === '兵') {
            const rowDiff = toRow - fromRow;
            const colDiff = Math.abs(toCol - fromCol);
            
            // 检查是否是向前移动两格
            if (Math.abs(rowDiff) === 2 && colDiff === 0) {
                const firstRow = fromRow + (rowDiff > 0 ? 1 : -1);
                const firstPiece = this.board[firstRow][fromCol];
                
                // 第一格有敌方棋子，淘汰并停止在第一格
                if (firstPiece && firstPiece.color !== movingPiece.color) {
                    // 显示淘汰动画
                    this.showCaptureAnimation(fromRow, fromCol, firstRow, fromCol, firstPiece, false);
                    
                    // 移动到第一格
                    this.board[firstRow][fromCol] = movingPiece;
                    this.board[fromRow][fromCol] = null;
                    movingPiece.row = firstRow;
                    movingPiece.col = fromCol;
                    
                    // 延迟渲染
                    setTimeout(() => {
                        this.renderBoard();
                    }, 150);
                    return;
                }
            }
        }
        
        // 界限突破车：检查是否要顶出友方棋子
        if (movingPiece.isBoundaryBreak && movingPiece.type === '车' && targetPiece && targetPiece.color === movingPiece.color) {
            // 计算顶出方向
            const dr = Math.sign(toRow - fromRow);
            const dc = Math.sign(toCol - fromCol);
            let pushRow = toRow + dr;
            let pushCol = toCol + dc;
            
            // 检查顶出位置是否在棋盘内且为空
            if (pushRow >= 0 && pushRow < 10 && pushCol >= 0 && pushCol < 9 && this.board[pushRow][pushCol] === null) {
                // 顶出友方棋子
                this.board[pushRow][pushCol] = targetPiece;
                targetPiece.row = pushRow;
                targetPiece.col = pushCol;
            } else {
                // 无法顶出，移动无效
                return;
            }
        }
        
        // sp·载具叠加机制：如果被吃的是sp·载具，同时淘汰其上所有叠加棋子（它们不在棋盘上）
        let extraCapturedPieces = [];
        if (targetPiece && targetPiece.color !== movingPiece.color) {
            if (targetPiece.isFamousGeneral && ['车', '马', '象'].includes(targetPiece.type)) {
                const stackKey = this.getStackKey(toRow, toCol);
                const stackedPieces = this.stackedPiecesMap.get(stackKey);
                if (stackedPieces && stackedPieces.length > 0) {
                    extraCapturedPieces = [...stackedPieces];
                    this.stackedPiecesMap.delete(stackKey);
                }
            }
        }
        
        // 检查是否吃子
        const isCapture = targetPiece !== null && targetPiece.color !== movingPiece.color;
        const isKingCaptured = isCapture && targetPiece.type === '将';
        
        // 如果吃子，先显示动画（在移动之前获取被吃棋子元素）
        if (isCapture) {
            this.showCaptureAnimation(fromRow, fromCol, toRow, toCol, targetPiece, isKingCaptured);

            // 叠加棋子被连带淘汰：只进“被吃列表”，不需要从棋盘移除（它们本来不在棋盘上）
            if (extraCapturedPieces.length > 0) {
                setTimeout(() => {
                    for (const capturedPiece of extraCapturedPieces) {
                        const capturedColor = capturedPiece.color;
                        this.capturedPieces[capturedColor].push({
                            type: capturedPiece.type,
                            isBoundaryBreak: capturedPiece.isBoundaryBreak || false
                        });
                    }
                    this.updateCapturedPiecesDisplay();
                }, 180);
            }
        }
        
        // 如果移动的是载具本身（sp·车 / sp·马 / sp·相），需要把叠加列表从旧位置迁移到新位置
        let carriedStack = null;
        if (movingPiece && movingPiece.isFamousGeneral && ['车', '马', '象'].includes(movingPiece.type)) {
            const oldKey = this.getStackKey(fromRow, fromCol);
            const stack = this.stackedPiecesMap.get(oldKey);
            if (stack && stack.length > 0) {
                carriedStack = stack;
                this.stackedPiecesMap.delete(oldKey);
            }
        }

        // 执行移动
        this.board[toRow][toCol] = this.board[fromRow][fromCol];
        this.board[fromRow][fromCol] = null;
        
        // 更新棋子位置
        if (this.board[toRow][toCol]) {
            this.board[toRow][toCol].row = toRow;
            this.board[toRow][toCol].col = toCol;
        }

        // 载具携带的叠加棋子：跟随载具位置更新（它不在棋盘上，但坐标用于显示/被吃记录）
        const movedPiece = this.board[toRow][toCol];
        if (movedPiece && movedPiece.isFamousGeneral && ['车', '马', '象'].includes(movedPiece.type)) {
            const newKey = this.getStackKey(toRow, toCol);
            if (carriedStack && carriedStack.length > 0) {
                // 将旧位置上的叠加列表迁移到新位置
                this.stackedPiecesMap.set(newKey, carriedStack);
            }
            const stacked = this.stackedPiecesMap.get(newKey) || [];
            stacked.forEach(p => {
                p.row = toRow;
                p.col = toCol;
            });
        }
        
        // 检查是否吃掉了将/帅
        if (isKingCaptured) {
            setTimeout(() => {
                const winnerColor = targetPiece.color === 'red' ? 'black' : 'red';
                this.endGame(winnerColor);
            }, 800);
            return;
        }
        
        // 如果不是吃子或不是将/帅被吃，延迟渲染棋盘让动画先播放
        if (isCapture) {
            setTimeout(() => {
                this.renderBoard();
            }, 150);
        } else {
            this.renderBoard();
        }
    }
    
    // 显示吃子动画
    showCaptureAnimation(fromRow, fromCol, toRow, toCol, capturedPiece, isKingCaptured) {
        const boardElement = document.getElementById('gameBoard');
        
        // 记录被吃的棋子
        const capturedColor = capturedPiece.color;
        this.capturedPieces[capturedColor].push({
            type: capturedPiece.type,
            isBoundaryBreak: capturedPiece.isBoundaryBreak || false
        });
        this.updateCapturedPiecesDisplay();
        
        // 获取被吃棋子的元素（在移动之前，此时棋子还在棋盘上）
        const capturedCell = document.querySelector(`.cell[data-row="${toRow}"][data-col="${toCol}"]`);
        let capturedPieceElement = null;
        if (capturedCell) {
            capturedPieceElement = capturedCell.querySelector('.piece');
        }
        
        // 创建量子特效背景
        this.createQuantumEffect(toCol * 60 + 30, toRow * 60 + 30);
        
        // 创建"吃"字动画 - 增强版
        const eatText = document.createElement('div');
        eatText.className = 'eat-text';
        eatText.textContent = isKingCaptured ? '将死！' : '吃！';
        eatText.style.left = `${toCol * 60 + 30}px`;
        eatText.style.top = `${toRow * 60 + 30}px`;
        if (isKingCaptured) {
            eatText.style.fontSize = '3.5em';
            eatText.style.color = '#ffd700';
            eatText.style.textShadow = `
                0 0 10px rgba(255, 215, 0, 0.8),
                0 0 20px rgba(255, 215, 0, 0.6),
                0 0 30px rgba(255, 215, 0, 0.4),
                0 0 40px rgba(255, 215, 0, 0.2)
            `;
        } else {
            eatText.style.fontSize = '2.5em';
            eatText.style.color = '#ff4444';
            eatText.style.textShadow = `
                0 0 10px rgba(255, 68, 68, 0.8),
                0 0 20px rgba(255, 68, 68, 0.6),
                0 0 30px rgba(255, 68, 68, 0.4)
            `;
        }
        boardElement.appendChild(eatText);
        
        // 创建被吃棋子名称提示
        const pieceNameText = document.createElement('div');
        pieceNameText.className = 'captured-piece-name';
        pieceNameText.textContent = (capturedPiece.isBoundaryBreak ? '界·' : '') + capturedPiece.type;
        pieceNameText.style.left = `${toCol * 60 + 30}px`;
        pieceNameText.style.top = `${toRow * 60 + 50}px`;
        pieceNameText.style.color = capturedColor === 'red' ? '#dc143c' : '#000';
        boardElement.appendChild(pieceNameText);
        
        // 使用GSAP创建文字动画序列
        const textTimeline = gsap.timeline();
        
        // "吃"字出现动画
        textTimeline.fromTo(eatText, 
            {
                scale: 0,
                rotation: -180,
                opacity: 0
            },
            {
                scale: 1.8,
                rotation: 0,
                opacity: 1,
                duration: 0.5,
                ease: "back.out(2)"
            }
        );
        
        // 棋子名称出现
        textTimeline.fromTo(pieceNameText,
            {
                scale: 0,
                opacity: 0,
                y: 10
            },
            {
                scale: 1,
                opacity: 1,
                y: 0,
                duration: 0.3,
                ease: "back.out(1.7)"
            },
            "-=0.2"
        );
        
        // 使用Anime.js添加文字闪烁和震动效果
        if (isKingCaptured) {
            anime({
                targets: eatText,
                scale: [1.8, 1.6, 1.8],
                duration: 300,
                easing: 'easeInOutQuad',
                loop: 3
            });
        } else {
            anime({
                targets: eatText,
                translateX: [0, -5, 5, -5, 0],
                translateY: [0, -5, 5, -5, 0],
                duration: 400,
                easing: 'easeInOutQuad'
            });
        }
        
        // 文字消失动画
        textTimeline.to([eatText, pieceNameText], {
            scale: 0.8,
            opacity: 0,
            y: -40,
            rotation: 180,
            duration: 0.5,
            delay: 0.6,
            ease: "power2.in",
            onComplete: () => {
                if (eatText.parentNode) eatText.remove();
                if (pieceNameText.parentNode) pieceNameText.remove();
            }
        });
        
        // 如果找到了被吃的棋子元素，创建飞出动画
        if (capturedPieceElement) {
            // 获取棋子的实际位置（相对于棋盘）
            const cellLeft = toCol * 60;
            const cellTop = toRow * 60;
            
            // 创建飞出棋子的克隆
            const flyOutPiece = capturedPieceElement.cloneNode(true);
            flyOutPiece.style.position = 'absolute';
            flyOutPiece.style.left = `${cellLeft + 5}px`;
            flyOutPiece.style.top = `${cellTop + 5}px`;
            flyOutPiece.style.width = '50px';
            flyOutPiece.style.height = '50px';
            flyOutPiece.style.zIndex = '1000';
            flyOutPiece.style.pointerEvents = 'none';
            flyOutPiece.style.margin = '0';
            flyOutPiece.classList.add('flying-out');
            boardElement.appendChild(flyOutPiece);
            
            // 计算飞出方向（根据吃子方向，飞出棋盘外）
            const rowDiff = toRow - fromRow;
            const colDiff = toCol - fromCol;
            const distance = Math.sqrt(rowDiff * rowDiff + colDiff * colDiff) || 1;
            const flyDistance = 600;
            const directionX = colDiff / distance;
            const directionY = rowDiff / distance;
            
            // 立即隐藏原棋子
            gsap.set(capturedPieceElement, { opacity: 0, visibility: 'hidden' });
            
            // 使用Anime.js创建更流畅的飞出动画
            anime({
                targets: flyOutPiece,
                translateX: directionX * flyDistance,
                translateY: directionY * flyDistance,
                rotate: 1080,
                scale: [1, 0.3, 0],
                opacity: [1, 0.8, 0],
                filter: ['blur(0px)', 'blur(3px)', 'blur(5px)'],
                duration: 1000,
                easing: 'easeInQuad',
                complete: () => {
                    if (flyOutPiece.parentNode) {
                        flyOutPiece.remove();
                    }
                }
            });
            
            // 创建量子粒子爆炸效果
            this.createQuantumParticles(cellLeft + 30, cellTop + 30, capturedColor);
        }
    }
    
    // 创建量子特效
    createQuantumEffect(x, y) {
        const boardElement = document.getElementById('gameBoard');
        
        // 创建量子环效果
        for (let i = 0; i < 3; i++) {
            const ring = document.createElement('div');
            ring.className = 'quantum-ring';
            ring.style.left = x + 'px';
            ring.style.top = y + 'px';
            ring.style.width = '0px';
            ring.style.height = '0px';
            boardElement.appendChild(ring);
            
            anime({
                targets: ring,
                width: [0, 200 + i * 50],
                height: [0, 200 + i * 50],
                opacity: [0.8, 0],
                duration: 800 + i * 200,
                delay: i * 100,
                easing: 'easeOutQuad',
                complete: () => ring.remove()
            });
        }
        
        // 创建量子闪光点
        for (let i = 0; i < 8; i++) {
            const spark = document.createElement('div');
            spark.className = 'quantum-spark';
            spark.style.left = x + 'px';
            spark.style.top = y + 'px';
            boardElement.appendChild(spark);
            
            const angle = (i / 8) * Math.PI * 2;
            const distance = 80;
            
            anime({
                targets: spark,
                translateX: Math.cos(angle) * distance,
                translateY: Math.sin(angle) * distance,
                scale: [0, 1.5, 0],
                opacity: [0, 1, 0],
                duration: 600,
                delay: i * 50,
                easing: 'easeOutQuad',
                complete: () => spark.remove()
            });
        }
    }
    
    // 创建量子粒子效果
    createQuantumParticles(x, y, color) {
        const boardElement = document.getElementById('gameBoard');
        const particleColor = color === 'red' ? '#ff4444' : '#333';
        
        // 创建大量量子粒子
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'quantum-particle';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.background = particleColor;
            boardElement.appendChild(particle);
            
            const angle = Math.random() * Math.PI * 2;
            const distance = 100 + Math.random() * 200;
            const size = 3 + Math.random() * 5;
            
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            
            anime({
                targets: particle,
                translateX: Math.cos(angle) * distance,
                translateY: Math.sin(angle) * distance,
                scale: [1, 0],
                opacity: [1, 0],
                rotate: Math.random() * 720,
                duration: 800 + Math.random() * 400,
                easing: 'easeOutExpo',
                complete: () => particle.remove()
            });
        }
        
        // 创建能量波
        for (let i = 0; i < 5; i++) {
            const wave = document.createElement('div');
            wave.className = 'quantum-wave';
            wave.style.left = x + 'px';
            wave.style.top = y + 'px';
            wave.style.borderColor = particleColor;
            boardElement.appendChild(wave);
            
            anime({
                targets: wave,
                width: [0, 300],
                height: [0, 300],
                opacity: [0.6, 0],
                duration: 1000,
                delay: i * 150,
                easing: 'easeOutQuad',
                complete: () => wave.remove()
            });
        }
    }
    
    // 更新被吃棋子显示
    updateCapturedPiecesDisplay() {
        const redList = document.getElementById('redCapturedPieces');
        const blackList = document.getElementById('blackCapturedPieces');
        
        if (redList) {
            redList.innerHTML = '';
            this.capturedPieces.red.forEach((piece, index) => {
                const item = document.createElement('div');
                item.className = 'captured-piece-item';
                item.textContent = (piece.isBoundaryBreak ? '界·' : '') + piece.type;
                item.style.color = '#dc143c';
                
                // 添加进入动画
                if (typeof gsap !== 'undefined') {
                    gsap.fromTo(item,
                        { opacity: 0, scale: 0, x: -20 },
                        { opacity: 1, scale: 1, x: 0, duration: 0.3, delay: index * 0.05, ease: "back.out(1.7)" }
                    );
                }
                
                redList.appendChild(item);
            });
        }
        
        if (blackList) {
            blackList.innerHTML = '';
            this.capturedPieces.black.forEach((piece, index) => {
                const item = document.createElement('div');
                item.className = 'captured-piece-item';
                item.textContent = (piece.isBoundaryBreak ? '界·' : '') + piece.type;
                item.style.color = '#000';
                
                // 添加进入动画
                if (typeof gsap !== 'undefined') {
                    gsap.fromTo(item,
                        { opacity: 0, scale: 0, x: -20 },
                        { opacity: 1, scale: 1, x: 0, duration: 0.3, delay: index * 0.05, ease: "back.out(1.7)" }
                    );
                }
                
                blackList.appendChild(item);
            });
        }
    }
    
    // 创建吃子粒子效果（保留兼容性）
    createCaptureParticles(x, y) {
        this.createQuantumParticles(x, y, 'red');
    }
    
    // 旧版粒子效果（已废弃，使用量子粒子）
    createOldParticles(x, y) {
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.style.position = 'absolute';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.width = '4px';
            particle.style.height = '4px';
            particle.style.background = '#ff6b6b';
            particle.style.borderRadius = '50%';
            particle.style.pointerEvents = 'none';
            particle.style.zIndex = '1001';
            document.getElementById('gameBoard').appendChild(particle);
            
            anime({
                targets: particle,
                translateX: () => anime.random(-80, 80),
                translateY: () => anime.random(-80, 80),
                scale: [1, 0],
                opacity: [1, 0],
                duration: anime.random(500, 800),
                easing: 'easeOutExpo',
                complete: () => particle.remove()
            });
        }
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 'red' ? 'black' : 'red';
    }

    updateCurrentPlayer() {
        const playerElement = document.getElementById('currentPlayer');
        playerElement.textContent = this.currentPlayer === 'red' ? '红方' : '黑方';
        playerElement.className = this.currentPlayer === 'red' ? '' : 'black';
    }

    updateGameModeText() {
        const modeElement = document.getElementById('gameModeText');
        if (modeElement) {
            modeElement.textContent = this.gameMode === 'singlePlayer' ? '单人游戏（AI对手）' : '双人游戏';
        }
    }

    isInCheck(color) {
        const king = this.findKing(color);
        if (!king) return false;

        // 检查是否被对方任何棋子攻击
        const opponentColor = color === 'red' ? 'black' : 'red';
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 9; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === opponentColor) {
                    if (this.isValidMove(row, col, king.row, king.col)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    checkGameStatus() {
        // 首先检查将/帅是否还存在
        const redKing = this.findKing('red');
        const blackKing = this.findKing('black');
        
        if (!redKing) {
            this.endGame('black');
            return;
        }
        
        if (!blackKing) {
            this.endGame('red');
            return;
        }
        
        // 检查是否被将军
        if (this.isInCheck(this.currentPlayer)) {
            // sp·仕：被将军时解锁“换位”
            this.unlockSPAdvisorSwap(this.currentPlayer);
            this.setInCheckStyle(true);
            // 检查是否将死
            if (this.isCheckmate(this.currentPlayer)) {
                const winner = this.currentPlayer === 'red' ? '黑方' : '红方';
                this.endGame(winner === '红方' ? 'red' : 'black', '将死');
            } else {
                this.showStatus('将军！');
            }
        } else {
            this.setInCheckStyle(false);
            this.showStatus('');
        }
    }

    // 设置被将军时的高亮样式
    setInCheckStyle(isInCheck) {
        const board = document.getElementById('gameBoard');
        const status = document.getElementById('statusMessage');
        if (board) {
            board.classList.toggle('in-check', !!isInCheck);
        }
        if (status) {
            status.classList.toggle('in-check', !!isInCheck);
        }
    }

    unlockSPAdvisorSwap(color) {
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 9; col++) {
                const p = this.board[row][col];
                if (p && p.color === color && p.isFamousGeneral && p.type === '士') {
                    p.swapUnlocked = true;
                }
            }
        }
    }

    swapAdvisorWithKing(advisorRow, advisorCol) {
        const advisor = this.board[advisorRow][advisorCol];
        if (!advisor || !advisor.isFamousGeneral || advisor.type !== '士' || !advisor.swapUnlocked) return false;
        const kingPos = this.findKing(advisor.color);
        if (!kingPos) return false;
        const king = this.board[kingPos.row][kingPos.col];
        if (!king) return false;

        // 交换位置
        this.board[advisorRow][advisorCol] = king;
        this.board[kingPos.row][kingPos.col] = advisor;
        king.row = advisorRow;
        king.col = advisorCol;
        advisor.row = kingPos.row;
        advisor.col = kingPos.col;

        this.renderBoard();
        return true;
    }
    
    // 结束游戏
    endGame(winnerColor, reason = '将/帅被吃') {
        this.gameOver = true;
        const winnerName = winnerColor === 'red' ? '红方' : '黑方';
        this.showGameOverModal(winnerName, reason);
    }
    
    // 显示游戏结束弹窗
    showGameOverModal(winnerName, reason) {
        const modal = document.getElementById('gameOverModal');
        const winnerText = document.getElementById('winnerText');
        const modalContent = modal.querySelector('.modal-content');
        const buttons = modal.querySelectorAll('.modal-buttons button');
        
        winnerText.innerHTML = `
            <div class="winner-name">${winnerName} 获胜！</div>
            <div class="win-reason">${reason === '将死' ? '将死！' : '将/帅被吃！'}</div>
        `;
        
        modal.style.display = 'flex';
        
        const winnerNameEl = winnerText.querySelector('.winner-name');
        const winReasonEl = winnerText.querySelector('.win-reason');
        
        // 使用GSAP创建游戏结束弹窗动画
        // 重置初始状态
        gsap.set([winnerNameEl, winReasonEl], { opacity: 0, y: 20 });
        gsap.set(modal, { opacity: 0 });
        gsap.set(modalContent, { scale: 0.8, rotation: -5 });
        gsap.set(buttons, { opacity: 0, y: 20 });
        
        // 弹窗进入动画
        gsap.to(modal, {
            opacity: 1,
            duration: 0.3,
            ease: "power2.out"
        });
        
        gsap.to(modalContent, {
            scale: 1,
            rotation: 0,
            duration: 0.4,
            ease: "back.out(1.7)"
        });
        
        // 文字依次出现
        gsap.to(winnerNameEl, {
            opacity: 1,
            y: 0,
            scale: 1.2,
            duration: 0.4,
            delay: 0.2,
            ease: "back.out(1.7)"
        });
        
        gsap.to(winnerNameEl, {
            scale: 1,
            duration: 0.2,
            delay: 0.6
        });
        
        gsap.to(winReasonEl, {
            opacity: 1,
            y: 0,
            duration: 0.3,
            delay: 0.4,
            ease: "power2.out"
        });
        
        // 按钮出现
        gsap.to(buttons, {
            opacity: 1,
            y: 0,
            duration: 0.3,
            delay: 0.6,
            ease: "power2.out",
            stagger: 0.1
        });
        
        // 绑定按钮事件
        document.getElementById('restartGameBtn').onclick = () => {
            gsap.to(modal, {
                opacity: 0,
                scale: 0.8,
                duration: 0.2,
                ease: "power2.in",
                onComplete: () => {
                    modal.style.display = 'none';
                    this.resetGame();
                }
            });
        };
        
        document.getElementById('backToMenuModalBtn').onclick = () => {
            gsap.to(modal, {
                opacity: 0,
                scale: 0.8,
                duration: 0.2,
                ease: "power2.in",
                onComplete: () => {
                    modal.style.display = 'none';
                    this.backToMenu();
                }
            });
        };
    }

    isCheckmate(color) {
        // 尝试所有可能的移动，看是否能解除将军
        for (let fromRow = 0; fromRow < 10; fromRow++) {
            for (let fromCol = 0; fromCol < 9; fromCol++) {
                const piece = this.board[fromRow][fromCol];
                if (piece && piece.color === color) {
                    for (let toRow = 0; toRow < 10; toRow++) {
                        for (let toCol = 0; toCol < 9; toCol++) {
                            if (this.isValidMove(fromRow, fromCol, toRow, toCol)) {
                                // 尝试移动
                                const originalPiece = this.board[toRow][toCol];
                                this.board[toRow][toCol] = this.board[fromRow][fromCol];
                                this.board[fromRow][fromCol] = null;

                                const stillInCheck = this.isInCheck(color);

                                // 恢复
                                this.board[fromRow][fromCol] = this.board[toRow][toCol];
                                this.board[toRow][toCol] = originalPiece;

                                if (!stillInCheck) {
                                    return false; // 有解将的方法
                                }
                            }
                        }
                    }
                }
            }
        }
        return true; // 无解，将死
    }

    // AI移动逻辑
    makeAIMove() {
        // 只在单人模式下执行AI移动
        if (this.gameMode !== 'singlePlayer') return;
        if (this.gameOver || this.currentPlayer !== 'black') return;

        const moves = this.getAllValidMoves('black');
        if (moves.length === 0) return;

        // 评估每个移动的分数
        let bestMove = null;
        let bestScore = -Infinity;

        for (const move of moves) {
            const score = this.evaluateMove(move);
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }

        if (bestMove) {
            this.movePiece(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
            
            // 如果吃掉了将/帅，movePiece已经处理了游戏结束，不需要继续
            if (this.gameOver) {
                return;
            }
            
            this.switchPlayer();
            this.checkGameStatus();
        }
    }

    getAllValidMoves(color) {
        const moves = [];
        for (let fromRow = 0; fromRow < 10; fromRow++) {
            for (let fromCol = 0; fromCol < 9; fromCol++) {
                const piece = this.board[fromRow][fromCol];
                if (piece && piece.color === color) {
                    for (let toRow = 0; toRow < 10; toRow++) {
                        for (let toCol = 0; toCol < 9; toCol++) {
                            if (this.isValidMove(fromRow, fromCol, toRow, toCol)) {
                                moves.push({
                                    fromRow,
                                    fromCol,
                                    toRow,
                                    toCol,
                                    piece: piece.type
                                });
                            }
                        }
                    }
                }
            }
        }
        return moves;
    }

    evaluateMove(move) {
        let score = 0;

        // 执行移动
        const originalPiece = this.board[move.toRow][move.toCol];
        this.board[move.toRow][move.toCol] = this.board[move.fromRow][move.fromCol];
        this.board[move.fromRow][move.fromCol] = null;

        // 1. 吃子得分（优先吃价值高的棋子）
        if (originalPiece) {
            const pieceValues = {
                '将': 10000,
                '车': 90,
                '炮': 45,
                '马': 40,
                '象': 20,
                '士': 20,
                '兵': 10
            };
            score += pieceValues[originalPiece.type] || 0;
        }

        // 2. 攻击对方将/帅
        if (this.isInCheck('red')) {
            score += 500;
        }

        // 3. 保护自己的将/帅
        if (this.isInCheck('black')) {
            score -= 1000;
        }

        // 4. 中心控制（鼓励向中心移动）
        const centerBonus = 5 - Math.abs(move.toRow - 4.5) - Math.abs(move.toCol - 4);
        score += centerBonus;

        // 5. 棋子价值位置（车、马、炮向前推进）
        if (move.piece === '车' || move.piece === '马' || move.piece === '炮') {
            if (move.toRow > move.fromRow) {
                score += 5; // 向前推进
            }
        }

        // 6. 兵过河
        if (move.piece === '兵' && move.fromRow >= 5 && move.toRow < 5) {
            score += 15;
        }

        // 恢复棋盘
        this.board[move.fromRow][move.fromCol] = this.board[move.toRow][move.toCol];
        this.board[move.toRow][move.toCol] = originalPiece;

        // 添加随机性，避免AI过于可预测
        score += Math.random() * 5;

        return score;
    }

    showStatus(message) {
        document.getElementById('statusMessage').textContent = message;
    }

    resetGame() {
        this.board = Array(10).fill(null).map(() => Array(9).fill(null));
        this.currentPlayer = 'red';
        this.selectedPiece = null;
        this.gameOver = false;
        this.capturedPieces = {
            red: [],
            black: []
        };
        this.stackedPiecesMap.clear(); // 清除叠加关系
        this.initBoard();
        this.renderBoard();
        this.showStatus('');
        this.updateCapturedPiecesDisplay();
    }

    backToMenu() {
        const menu = document.getElementById('mainMenu');
        const gameContainer = document.getElementById('gameContainer');
        
        // 使用GSAP添加切换动画
        gsap.to(gameContainer, {
            opacity: 0,
            scale: 0.95,
            duration: 0.3,
            ease: "power2.in",
            onComplete: () => {
                gameContainer.style.display = 'none';
                menu.style.display = 'flex';
                
                // 菜单进入动画
                gsap.fromTo(menu, 
                    { opacity: 0, scale: 0.9 },
                    { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.7)" }
                );
            }
        });
    }
}

// 菜单控制
let game = null;

document.addEventListener('DOMContentLoaded', () => {
    // 主菜单按钮事件
    document.getElementById('singlePlayerBtn').addEventListener('click', () => {
        startGame('singlePlayer');
    });

    document.getElementById('twoPlayerBtn').addEventListener('click', () => {
        startGame('twoPlayer');
    });
});

function startGame(gameMode) {
    const menu = document.getElementById('mainMenu');
    const gameContainer = document.getElementById('gameContainer');
    
    // 使用GSAP添加切换动画
    gsap.to(menu, {
        opacity: 0,
        scale: 0.9,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
            menu.style.display = 'none';
            gameContainer.style.display = 'block';
            
            // 游戏界面进入动画
            gsap.fromTo(gameContainer, 
                { opacity: 0, scale: 0.95 },
                { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(1.7)" }
            );
            
            // 创建新游戏
            game = new ChessGame(gameMode);
            window.game = game; // 暴露到全局，供配置系统使用
        }
    });
}

// 技能系统类
class SkillSystem {
    constructor(game) {
        this.game = game;
        this.panel = document.getElementById('pieceSkillPanel');
        this.hint = document.getElementById('skillHint');
    }

    // 获取棋子的技能列表
    getPieceSkills(piece, row, col) {
        if (!piece) return [];

        const skills = [];

        // 界·车：被动技能“界限突破”
        if (piece.isBoundaryBreak && piece.type === '车') {
            const desc = '界限突破：当界车直线移动到友方棋子所在格子，且该友方棋子前一格为空时，会将该友方棋子顺着移动方向顶出一格。';
            skills.push({
                id: 'boundaryRookPassive',
                name: '界限突破',
                icon: '⚡',
                description: desc,
                enabled: false,
                disabledReason: desc,
                active: false
            });
        }

        // sp·载具（车/马/相）的“下X”技能（按钮永远展示，没乘客则置灰）
        if (piece.isFamousGeneral && ['车', '马', '象'].includes(piece.type)) {
            const key = this.game.getStackKey(row, col);
            const stacked = this.game.stackedPiecesMap.get(key) || [];
            const map = { '车': { name: '下车', icon: '⬇' }, '马': { name: '下马', icon: '⬇' }, '象': { name: '下相', icon: '⬇' } };
            const ui = map[piece.type];
            skills.push({
                id: 'dismount',
                name: ui.name,
                icon: ui.icon,
                description: `${ui.name}：将叠加在该棋子上的友方棋子放到周围 1 格的空位。再次点击可取消。`,
                enabled: stacked.length > 0,
                disabledReason: stacked.length > 0 ? '' : `${ui.name}：将叠加在该棋子上的友方棋子放到周围 1 格的空位。`,
                active: this.game.dismountMode.active &&
                       this.game.dismountMode.carrierRow === row &&
                       this.game.dismountMode.carrierCol === col
            });
        }

        // sp·仕：换位（被将军时解锁，之后可随时使用）
        if (piece.isFamousGeneral && piece.type === '士') {
            const unlocked = piece.swapUnlocked === true;
            skills.push({
                id: 'swap',
                name: '换位',
                icon: '⇄',
                description: '换位：与己方帅/将直接交换位置（被将军时解锁，解锁后可随时使用）。',
                enabled: unlocked,
                disabledReason: '换位：与己方帅/将直接交换位置（被将军时解锁）。',
                active: false
            });
        }

        // 可以在这里添加其他棋子的技能
        // 例如：sp·炮的"连击"、sp·仕的"换位"等

        return skills;
    }

    // 更新技能面板
    update(selectedPiece) {
        if (!this.panel || !this.hint) return;

        // 清空现有按钮
        const existingBtns = this.panel.querySelectorAll('.skill-btn');
        existingBtns.forEach(btn => btn.remove());

        if (!selectedPiece) {
            this.hint.textContent = '选择一个棋子查看其技能';
            return;
        }

        const [row, col] = selectedPiece;
        const piece = this.game.board[row][col];
        const skills = this.getPieceSkills(piece, row, col);

        if (skills.length === 0) {
            this.hint.textContent = '该棋子暂无技能';
            return;
        }

        // 创建技能按钮
        skills.forEach(skill => {
            const btn = document.createElement('button');
            btn.className = `skill-btn ${skill.active ? 'active' : ''}`;
            btn.type = 'button';
            if (!skill.enabled) btn.classList.add('is-disabled');
            btn.innerHTML = `
                <span class="skill-btn-icon">${skill.icon}</span>
                <span class="skill-btn-text">${skill.name}</span>
            `;
            
            // 绑定点击事件
            btn.addEventListener('click', () => {
                if (!skill.enabled) return; // 置灰不可用
                this.handleSkillClick(skill.id, row, col);
            });

            this.panel.insertBefore(btn, this.hint);
        });

        // 更新提示文字
        const activeSkill = skills.find(s => s.active);
        if (activeSkill) {
            this.hint.textContent = activeSkill.description;
        } else {
            const firstSkill = skills[0];
            this.hint.textContent = firstSkill.enabled ? firstSkill.description : (firstSkill.disabledReason || firstSkill.description);
        }
    }

    // 处理技能点击
    handleSkillClick(skillId, row, col) {
        if (skillId === 'dismount') {
            const piece = this.game.board[row][col];
            if (!piece || !piece.isFamousGeneral || !['车', '马', '象'].includes(piece.type)) return;
            
            // 再点一次可取消
            if (this.game.dismountMode.active && 
                this.game.dismountMode.carrierRow === row && 
                this.game.dismountMode.carrierCol === col) {
                this.game.exitDismountMode();
                // 取消后恢复普通移动提示
                this.game.clearMoveHintsOnly();
                this.game.showPossibleMoves(row, col);
            } else {
                this.game.enterDismountMode(row, col);
            }
            this.game.updateSkillPanel();
        }
        if (skillId === 'swap') {
            const ok = this.game.swapAdvisorWithKing(row, col);
            if (!ok) return;
            // 换位视作行动：结束回合
            this.game.clearSelection();
            this.game.switchPlayer();
            this.game.checkGameStatus();
            if (this.game.gameMode === 'singlePlayer' && this.game.currentPlayer === 'black' && !this.game.gameOver) {
                setTimeout(() => this.game.makeAIMove(), 500);
            }
        }
        // 可以在这里添加其他技能的处理逻辑
    }
}
