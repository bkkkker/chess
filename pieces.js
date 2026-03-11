// 基础棋子类
class Piece {
    constructor(color, row, col, isBoundaryBreak = false, isFamousGeneral = false) {
        this.color = color; // 'red' 或 'black'
        this.row = row;
        this.col = col;
        this.type = ''; // 子类设置
        this.skills = []; // 技能列表
        this.activeSkill = null; // 当前激活的技能
        this.isBoundaryBreak = isBoundaryBreak; // 是否是界限突破版本
        this.isFamousGeneral = isFamousGeneral; // 是否是一将成名版本
        this.stackedPieces = []; // 叠加的棋子列表（用于sp·马、sp·相、sp·车）
        this.moveCount = 0; // 移动次数（用于sp·炮）
        this.canMoveNextTurn = true; // 下回合是否可以移动（用于sp·炮）
    }

    // 获取所有可能的移动位置
    getPossibleMoves(board) {
        return [];
    }

    // 检查移动是否有效
    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        return false;
    }

    // 获取技能列表
    getSkills() {
        return this.skills;
    }

    // 设置激活技能
    setActiveSkill(skillName) {
        if (this.skills.find(s => s.name === skillName)) {
            this.activeSkill = skillName;
            return true;
        }
        return false;
    }

    // 执行技能
    useSkill(board, fromRow, fromCol, toRow, toCol) {
        if (this.activeSkill) {
            const skill = this.skills.find(s => s.name === this.activeSkill);
            if (skill && skill.execute) {
                return skill.execute(board, fromRow, fromCol, toRow, toCol, this);
            }
        }
        return false;
    }

    // 检查路径是否畅通
    isPathClear(board, fromRow, fromCol, toRow, toCol) {
        if (fromRow === toRow) {
            const start = Math.min(fromCol, toCol) + 1;
            const end = Math.max(fromCol, toCol);
            for (let c = start; c < end; c++) {
                if (board[fromRow][c] !== null) return false;
            }
        } else {
            const start = Math.min(fromRow, toRow) + 1;
            const end = Math.max(fromRow, toRow);
            for (let r = start; r < end; r++) {
                if (board[r][fromCol] !== null) return false;
            }
        }
        return true;
    }

    // 统计路径中的棋子数
    countPiecesInPath(board, fromRow, fromCol, toRow, toCol) {
        let count = 0;
        if (fromRow === toRow) {
            const start = Math.min(fromCol, toCol) + 1;
            const end = Math.max(fromCol, toCol);
            for (let c = start; c < end; c++) {
                if (board[fromRow][c] !== null) count++;
            }
        } else {
            const start = Math.min(fromRow, toRow) + 1;
            const end = Math.max(fromRow, toRow);
            for (let r = start; r < end; r++) {
                if (board[r][fromCol] !== null) count++;
            }
        }
        return count;
    }
}

// 车（Rook）
class Rook extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '车';
        this.skills = [
            {
                name: '标准移动',
                description: '直线移动，路径必须为空',
                execute: null // 使用默认移动
            },
            {
                name: '界限突破',
                description: '移动目标如果存在友方棋子，且移动方向前一格没有棋子，则目标位置的友方棋子被顶出一格',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        if (fromRow !== toRow && fromCol !== toCol) return false;
        
        // 界限突破版本：可以移动到友方棋子位置（会顶出）
        if (this.isBoundaryBreak) {
            const targetPiece = board[toRow][toCol];
            if (targetPiece && targetPiece.color === this.color) {
                // 目标是友方棋子，检查“移动方向前一格”是否为空
                const dr = Math.sign(toRow - fromRow);
                const dc = Math.sign(toCol - fromCol);
                let prevRow = toRow + dr;
                let prevCol = toCol + dc;
                // 检查前一格是否在棋盘内且为空
                if (prevRow >= 0 && prevRow < 10 && prevCol >= 0 && prevCol < 9) {
                    return board[prevRow][prevCol] === null;
                }
                return false;
            }
        }
        
        return this.isPathClear(board, fromRow, fromCol, toRow, toCol);
    }

    getPossibleMoves(board) {
        const moves = [];
        // 水平移动
        for (let col = 0; col < 9; col++) {
            if (col !== this.col && this.isValidMove(board, this.row, this.col, this.row, col)) {
                moves.push({ row: this.row, col });
            }
        }
        // 垂直移动
        for (let row = 0; row < 10; row++) {
            if (row !== this.row && this.isValidMove(board, this.row, this.col, row, this.col)) {
                moves.push({ row, col: this.col });
            }
        }
        return moves;
    }
}

// 马（Knight）
class Knight extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '马';
        this.skills = [
            {
                name: '标准移动',
                description: '日字移动，不能蹩马腿',
                execute: null
            },
            {
                name: '界限突破',
                description: '在日字格范围内不会再被限制（不需要检查蹩马腿）',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        if (!((rowDiff === 2 && colDiff === 1) || (rowDiff === 1 && colDiff === 2))) {
            return false;
        }

        // 界限突破版本：不需要检查蹩马腿
        if (this.isBoundaryBreak) {
            return true;
        }

        // 检查蹩马腿
        let blockRow, blockCol;
        if (rowDiff === 2) {
            blockRow = fromRow + (toRow > fromRow ? 1 : -1);
            blockCol = fromCol;
        } else {
            blockRow = fromRow;
            blockCol = fromCol + (toCol > fromCol ? 1 : -1);
        }

        return board[blockRow][blockCol] === null;
    }

    getPossibleMoves(board) {
        const moves = [];
        const directions = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];

        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// 象（Bishop）
class Bishop extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '象';
        this.skills = [
            {
                name: '标准移动',
                description: '田字移动，不能过河，不能塞象眼',
                execute: null
            },
            {
                name: '界限突破',
                description: '可以过河；过河后无法再回来',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
        this.hasCrossedRiver = false; // 是否已经过河
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        if (rowDiff !== 2 || colDiff !== 2) return false;

        // 界限突破版本：可以过河，但过河后无法再回来
        if (this.isBoundaryBreak) {
            if (this.hasCrossedRiver) {
                // 已经过河，不能再回到己方半场
                if (this.color === 'red' && toRow >= 5) return false;
                if (this.color === 'black' && toRow <= 4) return false;
            } else {
                // 检查是否要过河
                if (this.color === 'red' && toRow < 5) {
                    // 红方过河
                    this.hasCrossedRiver = true;
                } else if (this.color === 'black' && toRow > 4) {
                    // 黑方过河
                    this.hasCrossedRiver = true;
                }
            }
        } else {
            // 标准版本：象不能过河
            if (this.color === 'red' && toRow < 5) return false;
            if (this.color === 'black' && toRow > 4) return false;
        }

        // 检查塞象眼
        const blockRow = fromRow + (toRow > fromRow ? 1 : -1);
        const blockCol = fromCol + (toCol > fromCol ? 1 : -1);
        return board[blockRow][blockCol] === null;
    }

    getPossibleMoves(board) {
        const moves = [];
        const directions = [[-2, -2], [-2, 2], [2, -2], [2, 2]];

        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// 士（Advisor）
class Advisor extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '士';
        this.skills = [
            {
                name: '标准移动',
                description: '斜线移动，只能在九宫格内',
                execute: null
            },
            {
                name: '界限突破',
                description: '可以在米字格范围内前进两格',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        // 界限突破版本：可以在米字格范围内前进两格
        if (this.isBoundaryBreak) {
            // 米字格：斜线或直线，距离1或2
            if (!((rowDiff === 1 && colDiff === 1) || (rowDiff === 2 && colDiff === 2) || 
                  (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1) ||
                  (rowDiff === 2 && colDiff === 0) || (rowDiff === 0 && colDiff === 2))) {
                return false;
            }
            
            // 只能在九宫格内
            if (this.color === 'red') {
                if (toRow < 7 || toCol < 3 || toCol > 5) return false;
            } else {
                if (toRow > 2 || toCol < 3 || toCol > 5) return false;
            }
            
            // 前进两格时，中间格子必须为空
            if (rowDiff === 2 || colDiff === 2) {
                const midRow = fromRow + (toRow > fromRow ? 1 : -1);
                const midCol = fromCol + (toCol > fromCol ? 1 : -1);
                if (board[midRow][midCol] !== null) return false;
            }
            
            return true;
        }
        
        // 标准版本
        if (rowDiff !== 1 || colDiff !== 1) return false;

        // 士只能在九宫格内
        if (this.color === 'red') {
            if (toRow < 7 || toCol < 3 || toCol > 5) return false;
        } else {
            if (toRow > 2 || toCol < 3 || toCol > 5) return false;
        }

        return true;
    }

    getPossibleMoves(board) {
        const moves = [];
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// 将（King）
class King extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '将';
        this.skills = [
            {
                name: '标准移动',
                description: '直线移动，只能在九宫格内',
                execute: null
            },
            {
                name: '界限突破',
                description: '限定技：当"界·帅"被对将时，可以反击',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
        this.limitSkillUsed = false; // 限定技是否已使用
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        // 将只能在九宫格内，且只能走一格
        if (this.color === 'red') {
            if (toRow < 7 || toCol < 3 || toCol > 5) return false;
        } else {
            if (toRow > 2 || toCol < 3 || toCol > 5) return false;
        }

        // 将帅不能面对面
        if (fromCol === toCol) {
            let hasPieceBetween = false;
            const startRow = Math.min(fromRow, toRow) + 1;
            const endRow = Math.max(fromRow, toRow);
            for (let r = startRow; r < endRow; r++) {
                if (board[r][fromCol] !== null) {
                    hasPieceBetween = true;
                    break;
                }
            }
            if (!hasPieceBetween) {
                // 检查对面是否有对方的将/帅
                const otherKingColor = this.color === 'red' ? 'black' : 'red';
                for (let r = 0; r < 10; r++) {
                    const piece = board[r][fromCol];
                    if (piece && piece.type === '将' && piece.color === otherKingColor) {
                        return true; // 可以吃将/帅
                    }
                }
            }
        }

        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }

    getPossibleMoves(board) {
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// 炮（Cannon）
class Cannon extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '炮';
        this.skills = [
            {
                name: '标准移动',
                description: '直线移动，移动时路径为空，吃子时需隔一子',
                execute: null
            },
            {
                name: '界限突破',
                description: '可以同时跨过两枚棋子攻击',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        if (fromRow !== toRow && fromCol !== toCol) return false;

        const targetPiece = board[toRow][toCol];
        const piecesInPath = this.countPiecesInPath(board, fromRow, fromCol, toRow, toCol);

        if (targetPiece === null) {
            // 移动：路径必须为空
            return piecesInPath === 0;
        } else {
            // 吃子
            if (this.isBoundaryBreak) {
                // 界限突破：可以跨过1或2个棋子
                return piecesInPath === 1 || piecesInPath === 2;
            } else {
                // 标准版本：路径必须恰好有一个棋子作为炮台
                return piecesInPath === 1;
            }
        }
    }

    getPossibleMoves(board) {
        const moves = [];
        // 水平移动
        for (let col = 0; col < 9; col++) {
            if (col !== this.col && this.isValidMove(board, this.row, this.col, this.row, col)) {
                moves.push({ row: this.row, col });
            }
        }
        // 垂直移动
        for (let row = 0; row < 10; row++) {
            if (row !== this.row && this.isValidMove(board, this.row, this.col, row, this.col)) {
                moves.push({ row, col: this.col });
            }
        }
        return moves;
    }
}

// 兵（Pawn）
class Pawn extends Piece {
    constructor(color, row, col, isBoundaryBreak = false) {
        super(color, row, col, isBoundaryBreak);
        this.type = '兵';
        this.skills = [
            {
                name: '标准移动',
                description: '向前移动，过河后可横移',
                execute: null
            },
            {
                name: '界限突破',
                description: '过河后，向前移动距离变成两格；如果第一格被敌方棋子挡住，则淘汰该棋子并停止',
                execute: null
            }
        ];
        this.activeSkill = isBoundaryBreak ? '界限突破' : '标准移动';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        const rowDiff = toRow - fromRow;
        const colDiff = Math.abs(toCol - fromCol);

        if (this.color === 'red') {
            // 红方兵向上走（行数减小）
            if (rowDiff > 0) return false;
            
            // 界限突破版本：过河后向前移动两格
            if (this.isBoundaryBreak && fromRow <= 4) {
                // 已过河，向前移动可以是两格
                if (rowDiff === -2 && colDiff === 0) {
                    // 检查第一格是否有敌方棋子
                    const firstRow = fromRow - 1;
                    const firstPiece = board[firstRow][fromCol];
                    if (firstPiece && firstPiece.color !== this.color) {
                        // 第一格有敌方棋子，可以移动（会在movePiece中处理淘汰）
                        return true;
                    }
                    // 第一格为空，可以移动两格
                    return board[firstRow][fromCol] === null;
                }
            }
            
            if (fromRow > 4) {
                // 未过河，只能向前
                return rowDiff === -1 && colDiff === 0;
            } else {
                // 已过河，可以横移或向前一格
                return (rowDiff === -1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
            }
        } else {
            // 黑方兵向下走（行数增大）
            if (rowDiff < 0) return false;
            
            // 界限突破版本：过河后向前移动两格
            if (this.isBoundaryBreak && fromRow >= 5) {
                // 已过河，向前移动可以是两格
                if (rowDiff === 2 && colDiff === 0) {
                    // 检查第一格是否有敌方棋子
                    const firstRow = fromRow + 1;
                    const firstPiece = board[firstRow][fromCol];
                    if (firstPiece && firstPiece.color !== this.color) {
                        // 第一格有敌方棋子，可以移动（会在movePiece中处理淘汰）
                        return true;
                    }
                    // 第一格为空，可以移动两格
                    return board[firstRow][fromCol] === null;
                }
            }
            
            if (fromRow < 5) {
                // 未过河，只能向前
                return rowDiff === 1 && colDiff === 0;
            } else {
                // 已过河，可以横移或向前一格
                return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
            }
        }
    }

    getPossibleMoves(board) {
        const moves = [];
        if (this.color === 'red') {
            // 红方
            if (this.row > 4) {
                // 未过河
                if (this.row > 0) moves.push({ row: this.row - 1, col: this.col });
            } else {
                // 已过河
                if (this.row > 0) moves.push({ row: this.row - 1, col: this.col });
                if (this.col > 0) moves.push({ row: this.row, col: this.col - 1 });
                if (this.col < 8) moves.push({ row: this.row, col: this.col + 1 });
            }
        } else {
            // 黑方
            if (this.row < 5) {
                // 未过河
                if (this.row < 9) moves.push({ row: this.row + 1, col: this.col });
            } else {
                // 已过河
                if (this.row < 9) moves.push({ row: this.row + 1, col: this.col });
                if (this.col > 0) moves.push({ row: this.row, col: this.col - 1 });
                if (this.col < 8) moves.push({ row: this.row, col: this.col + 1 });
            }
        }
        
        // 过滤无效移动
        return moves.filter(move => 
            this.isValidMove(board, this.row, this.col, move.row, move.col)
        );
    }
}

// ========== 一将成名特殊棋子类 ==========

// sp·兵（一将成名兵）
class SPPawn extends Pawn {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '兵';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        // 先检查标准移动
        if (super.isValidMove(board, fromRow, fromCol, toRow, toCol)) {
            return true;
        }

        // sp·兵特殊技能：过河后可以斜向前移动一格
        const rowDiff = toRow - fromRow;
        const colDiff = Math.abs(toCol - fromCol);
        
        if (this.color === 'red') {
            // 红方：已过河（row <= 4），可以斜向前（向上）移动
            if (fromRow <= 4 && rowDiff === -1 && colDiff === 1) {
                return true;
            }
        } else {
            // 黑方：已过河（row >= 5），可以斜向前（向下）移动
            if (fromRow >= 5 && rowDiff === 1 && colDiff === 1) {
                return true;
            }
        }
        
        return false;
    }

    getPossibleMoves(board) {
        const moves = super.getPossibleMoves(board);
        
        // 添加斜向前移动
        if (this.color === 'red' && this.row <= 4) {
            // 红方已过河，可以斜向上
            if (this.row > 0 && this.col > 0) moves.push({ row: this.row - 1, col: this.col - 1 });
            if (this.row > 0 && this.col < 8) moves.push({ row: this.row - 1, col: this.col + 1 });
        } else if (this.color === 'black' && this.row >= 5) {
            // 黑方已过河，可以斜向下
            if (this.row < 9 && this.col > 0) moves.push({ row: this.row + 1, col: this.col - 1 });
            if (this.row < 9 && this.col < 8) moves.push({ row: this.row + 1, col: this.col + 1 });
        }
        
        return moves.filter(move => 
            this.isValidMove(board, this.row, this.col, move.row, move.col)
        );
    }
}

// sp·马（一将成名马）- 支持叠加
class SPKnight extends Knight {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '马';
    }

    // 叠加友方棋子
    stackPiece(piece) {
        if (piece && piece.color === this.color) {
            this.stackedPieces.push(piece);
            return true;
        }
        return false;
    }

    // 移除叠加棋子
    removeStackedPiece(piece) {
        const index = this.stackedPieces.indexOf(piece);
        if (index > -1) {
            this.stackedPieces.splice(index, 1);
            return true;
        }
        return false;
    }

    // 获取所有叠加棋子的移动方式（马的移动方式）
    getStackedMoves(board) {
        const moves = [];
        const directions = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        
        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// sp·相（一将成名相）- 支持叠加
class SPBishop extends Bishop {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '象';
    }

    // 叠加友方棋子
    stackPiece(piece) {
        if (piece && piece.color === this.color) {
            this.stackedPieces.push(piece);
            return true;
        }
        return false;
    }

    // 移除叠加棋子
    removeStackedPiece(piece) {
        const index = this.stackedPieces.indexOf(piece);
        if (index > -1) {
            this.stackedPieces.splice(index, 1);
            return true;
        }
        return false;
    }

    // 获取所有叠加棋子的移动方式（相的移动方式）
    getStackedMoves(board) {
        const moves = [];
        const directions = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
        
        for (const [dr, dc] of directions) {
            const newRow = this.row + dr;
            const newCol = this.col + dc;
            if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 9) {
                if (this.isValidMove(board, this.row, this.col, newRow, newCol)) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        return moves;
    }
}

// sp·仕（一将成名仕）
class SPAdvisor extends Advisor {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '士';
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        // 先检查标准移动
        if (super.isValidMove(board, fromRow, fromCol, toRow, toCol)) {
            return true;
        }

        // sp·仕特殊技能：当面临"将军"时，可以与己方"帅"交换位置
        // 这里需要在game.js中检查是否被将军，然后允许交换
        // 暂时先实现标准移动
        return false;
    }

    // 检查是否可以与帅交换位置
    canSwapWithKing(board) {
        // 需要在game.js中检查是否被将军
        // 找到己方帅的位置
        for (let r = 0; r < 10; r++) {
            for (let c = 0; c < 9; c++) {
                const piece = board[r][c];
                if (piece && piece.type === '将' && piece.color === this.color) {
                    // 检查是否在九宫格内
                    if (this.color === 'red') {
                        if (r >= 7 && c >= 3 && c <= 5) {
                            return { row: r, col: c };
                        }
                    } else {
                        if (r <= 2 && c >= 3 && c <= 5) {
                            return { row: r, col: c };
                        }
                    }
                }
            }
        }
        return null;
    }
}

// sp·炮（一将成名炮）
class SPCannon extends Cannon {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '炮';
        this.moveCount = 0; // 当前回合移动次数
        this.canMoveNextTurn = true; // 下回合是否可以移动
        this.hasCaptured = false; // 本回合是否已淘汰棋子
    }

    // 重置回合状态
    resetTurn() {
        if (this.moveCount >= 2) {
            // 如果上回合移动了两次，本回合不能移动
            this.canMoveNextTurn = false;
        } else {
            this.canMoveNextTurn = true;
        }
        this.moveCount = 0;
        this.hasCaptured = false;
    }

    isValidMove(board, fromRow, fromCol, toRow, toCol) {
        // 如果本回合不能移动，返回false
        if (!this.canMoveNextTurn) {
            return false;
        }

        const targetPiece = board[toRow][toCol];
        
        // sp·炮特殊技能：淘汰一枚棋子后，可以再次移动但无法攻击
        if (this.hasCaptured) {
            // 已经淘汰过棋子，只能移动到空位
            if (targetPiece !== null) {
                return false; // 不能攻击
            }
        }

        // 检查标准炮的移动规则
        return super.isValidMove(board, fromRow, fromCol, toRow, toCol);
    }
}

// sp·车（一将成名车）- 支持叠加
class SPRook extends Rook {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '车';
    }

    // 叠加友方棋子
    stackPiece(piece) {
        if (piece && piece.color === this.color) {
            this.stackedPieces.push(piece);
            return true;
        }
        return false;
    }

    // 移除叠加棋子
    removeStackedPiece(piece) {
        const index = this.stackedPieces.indexOf(piece);
        if (index > -1) {
            this.stackedPieces.splice(index, 1);
            return true;
        }
        return false;
    }

    // 获取所有叠加棋子的移动方式（车的移动方式）
    getStackedMoves(board) {
        const moves = [];
        
        // 横线移动
        for (let c = 0; c < 9; c++) {
            if (c !== this.col) {
                moves.push({ row: this.row, col: c });
            }
        }
        
        // 竖线移动
        for (let r = 0; r < 10; r++) {
            if (r !== this.row) {
                moves.push({ row: r, col: this.col });
            }
        }
        
        return moves.filter(move => 
            this.isValidMove(board, this.row, this.col, move.row, move.col)
        );
    }
}

// sp·帅（一将成名帅）
class SPKing extends King {
    constructor(color, row, col) {
        super(color, row, col, false);
        this.isFamousGeneral = true;
        this.type = '将';
        this.stackedWith = null; // 叠加的棋子
    }

    // 与其他棋子叠加
    stackWith(piece) {
        if (piece && piece.color === this.color) {
            this.stackedWith = piece;
            return true;
        }
        return false;
    }

    // 解除叠加
    unstack() {
        this.stackedWith = null;
    }

    // 当叠加棋子被淘汰时，回到己方米字格范围内指定位置
    returnToPalace(board, targetRow, targetCol) {
        // 检查目标位置是否在己方九宫格内
        if (this.color === 'red') {
            if (targetRow >= 7 && targetRow <= 9 && targetCol >= 3 && targetCol <= 5) {
                this.row = targetRow;
                this.col = targetCol;
                return true;
            }
        } else {
            if (targetRow >= 0 && targetRow <= 2 && targetCol >= 3 && targetCol <= 5) {
                this.row = targetRow;
                this.col = targetCol;
                return true;
            }
        }
        return false;
    }
}

// 棋子工厂
class PieceFactory {
    static createPiece(type, color, row, col, isBoundaryBreak = false, isFamousGeneral = false) {
        // 如果是一将成名版本，返回sp版本
        if (isFamousGeneral) {
            switch (type) {
                case '车':
                    return new SPRook(color, row, col);
                case '马':
                    return new SPKnight(color, row, col);
                case '象':
                    return new SPBishop(color, row, col);
                case '士':
                    return new SPAdvisor(color, row, col);
                case '将':
                    return new SPKing(color, row, col);
                case '炮':
                    return new SPCannon(color, row, col);
                case '兵':
                    return new SPPawn(color, row, col);
                default:
                    return null;
            }
        }
        
        // 标准版本或界限突破版本
        switch (type) {
            case '车':
                return new Rook(color, row, col, isBoundaryBreak);
            case '马':
                return new Knight(color, row, col, isBoundaryBreak);
            case '象':
                return new Bishop(color, row, col, isBoundaryBreak);
            case '士':
                return new Advisor(color, row, col, isBoundaryBreak);
            case '将':
                return new King(color, row, col, isBoundaryBreak);
            case '炮':
                return new Cannon(color, row, col, isBoundaryBreak);
            case '兵':
                return new Pawn(color, row, col, isBoundaryBreak);
            default:
                return null;
        }
    }
}
