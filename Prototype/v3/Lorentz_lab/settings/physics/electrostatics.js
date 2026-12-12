window.ElectrostaticsPhysics = {
  // Геометрическая проверка пересечения луча (x1,y1)-(x2,y2) со стеной (алгоритм Лианга—Барски)
  segmentIntersectsRect(x1, y1, x2, y2, r) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const p = [-dx, dx, -dy, dy];
    const q = [x1 - r.x, (r.x + r.w) - x1, y1 - r.y, (r.y + r.h) - y1];

    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  },

  // Пропускание поля через стены: 0 = глухой экран, 1/eps = диэлектрик
  getFieldTransmission(x1, y1, x2, y2, walls) {
    let transmission = 1.0;
    for (const w of walls || []) {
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

  getAcceleration(x, y, qParticle, level, playerObjects) {
    let ax = 0, ay = 0;
    const { K_COULOMB, SOFTENING_SQ } = GAME_CONFIG.PHYSICS;

    const allCharges = [
      ...(level.fixedCharges || []),
      ...playerObjects.filter(o => o.type === "charge")
    ];

    for (const c of allCharges) {
      const transmission = this.getFieldTransmission(c.x, c.y, x, y, level.walls);
      if (transmission === 0) continue;

      const dx = x - c.x;
      const dy = y - c.y;
      const distSq = dx * dx + dy * dy + SOFTENING_SQ;
      const dist = Math.sqrt(distSq);
      const forceMag = ((K_COULOMB * qParticle * c.q) / distSq) * transmission;

      ax += forceMag * (dx / dist);
      ay += forceMag * (dy / dist);
    }
    const eZones = level.electricZones;
    if (eZones) {
      for (let i = 0; i < eZones.length; i++) {
        const ez = eZones[i];
        if (x >= ez.x && x <= ez.x + ez.w && y >= ez.y && y <= ez.y + ez.h) {
          ax += qParticle * (ez.Ex || 0);
          ay += qParticle * (ez.Ey || 0);
        }
      }
    }
    return { ax, ay };
  }
};
