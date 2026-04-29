import * as THREE from 'three';

const PROP_BUILDERS = {
  BENCH(color = 0x8B4513) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.6), new THREE.MeshLambertMaterial({ color }));
    seat.position.y = 0.5;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0x555555 }));
    const leg2 = leg1.clone();
    leg1.position.set(-0.8, 0.25, 0); leg2.position.set(0.8, 0.25, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 0.08), new THREE.MeshLambertMaterial({ color }));
    back.position.set(0, 0.85, -0.26);
    g.add(seat, leg1, leg2, back);
    return g;
  },

  TRASH_CAN() {
    const g = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.8, 8), new THREE.MeshLambertMaterial({ color: 0x445544 }));
    can.position.y = 0.4;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 8), new THREE.MeshLambertMaterial({ color: 0x223322 }));
    lid.position.y = 0.84;
    g.add(can, lid);
    return g;
  },

  FIRE_HYDRANT() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 8), new THREE.MeshLambertMaterial({ color: 0xCC2200 }));
    body.position.y = 0.28;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshLambertMaterial({ color: 0xAA1100 }));
    top.position.y = 0.62;
    const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6), new THREE.MeshLambertMaterial({ color: 0xAA1100 }));
    nozzleL.rotation.z = Math.PI / 2;
    nozzleL.position.set(-0.28, 0.35, 0);
    const nozzleR = nozzleL.clone();
    nozzleR.position.set(0.28, 0.35, 0);
    g.add(body, top, nozzleL, nozzleR);
    return g;
  },

  BIKE_RACK() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x888888 });
    for (let i = -1; i <= 1; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), mat);
      post.position.set(i * 0.6, 0.5, 0);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 12, Math.PI), mat);
      hoop.rotation.x = -Math.PI / 2;
      hoop.position.set(i * 0.6, 1, 0);
      g.add(post, hoop);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), mat);
    bar.position.y = 0.9;
    g.add(bar);
    return g;
  },

  COMING_SOON_SIGN() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 6), mat);
    const post2 = post1.clone();
    post1.position.set(-0.6, 1, 0); post2.position.set(0.6, 1, 0);

    function makeSignTexture() {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#EEEEEE'; ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#CC2200'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText('COMING SOON', 64, 22);
      ctx.fillStyle = '#444'; ctx.font = '10px monospace';
      ctx.fillText('LUXURY CONDOS', 64, 40);
      ctx.fillText('from $850,000', 64, 54);
      return new THREE.CanvasTexture(c);
    }

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.7),
      new THREE.MeshLambertMaterial({ map: makeSignTexture(), side: THREE.DoubleSide })
    );
    board.position.y = 1.7;
    g.add(post1, post2, board);
    g.userData.isSign = true;
    return g;
  },

  STREETLIGHT() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x666666 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4, 6), mat);
    pole.position.y = 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), mat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.5, 3.85, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: 0xFFFFAA, emissive: 0xFFEE66 }));
    bulb.position.set(1.0, 3.85, 0);
    g.add(pole, arm, bulb);
    return g;
  },
};

export const PropFactory = {
  create(type) {
    return (PROP_BUILDERS[type] ?? PROP_BUILDERS.BENCH)();
  }
};
