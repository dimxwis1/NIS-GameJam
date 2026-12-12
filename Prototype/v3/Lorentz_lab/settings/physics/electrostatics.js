window.ElectrostaticsPhysics = {
  // Геометрическая проверка пересечения луча (x1,y1)-(x2,y2) со стеной (алгоритм Лианга—Барски без аллокаций)
  segmentIntersectsRect(x1, y1, x2, y2, r) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;

    if (dx === 0) {
      if (x1 < r.x || x1 > r.x + r.w) return false;
    } else {
      let tx1 = (r.x - x1) / dx;
      let tx2 = (r.x + r.w - x1) / dx;
      if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
      if (tx1 > t0) t0 = tx1;
      if (tx2 < t1) t1 = tx2;
      if (t0 > t1) return false;
    }

    if (dy === 0) {
      if (y1 < r.y || y1 > r.y + r.h) return false;
    } else {
      let ty1 = (r.y - y1) / dy;
      let ty2 = (r.y + r.h - y1) / dy;
      if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }
      if (ty1 > t0) t0 = ty1;
      if (ty2 < t1) t1 = ty2;
      if (t0 > t1) return false;
    }

    return true;
  },

  // Пропускание поля через стены: 0 = глухой экран, 1/eps = диэлектрик
  getFieldTransmission(x1, y1, x2, y2, walls) {
    if (!walls || walls.length === 0) return 1.0;
    let transmission = 1.0;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (this.segmentIntersectsRect(x1, y1, x2, y2, w)) {
        if (w.dielectricEps && w.dielectricEps > 1) {
          transmission /= w.dielectricEps;
        } else {
          return 0;
        }
      }
    }
    return transmission;
  },

  _addPointChargeAccel(x, y, qParticle, c, walls, K_COULOMB, SOFTENING_SQ, acc) {
    const transmission = this.getFieldTransmission(c.x, c.y, x, y, walls);
    if (transmission === 0) return;

    const dx = x - c.x;
    const dy = y - c.y;
    const distSq = dx * dx + dy * dy + SOFTENING_SQ;
    const dist = Math.sqrt(distSq);
    const forceMag = ((K_COULOMB * qParticle * c.q) / distSq) * transmission;

    acc.ax += forceMag * (dx / dist);
    acc.ay += forceMag * (dy / dist);
  },

  getAcceleration(x, y, qParticle, level, playerObjects) {
    const acc = { ax: 0, ay: 0 };
    const { K_COULOMB, SOFTENING_SQ } = GAME_CONFIG.PHYSICS;
    const walls = level.walls;

    // 1. Фиксированные точечные заряды уровня
    const fixed = level.fixedCharges;
    if (fixed) {
      for (let i = 0; i < fixed.length; i++) {
        this._addPointChargeAccel(x, y, qParticle, fixed[i], walls, K_COULOMB, SOFTENING_SQ, acc);
      }
    }

    // 2. Заряды, расставленные игроком
    for (let i = 0; i < playerObjects.length; i++) {
      const o = playerObjects[i];
      if (o.type === "charge") {
        this._addPointChargeAccel(x, y, qParticle, o, walls, K_COULOMB, SOFTENING_SQ, acc);
      }
    }

    return acc;
  }
};
