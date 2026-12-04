import * as THREE from 'three';
import { CharacterAppearance, DEFAULT_MALE_APPEARANCE } from '../game/characterConfig';
import { ObjectVisualKind } from '../game/types';
import { buildSculptedCharacter } from './characterBuilder';
import { ProceduralTextureSet } from './textures';

export interface PlayerRig {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  lanternLight: THREE.PointLight;
  dispose?: () => void;
}

export interface PropVisualRefs {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  dynamicParts: Record<string, THREE.Object3D>;
}

function addContactShadow(parent: THREE.Group, tex: THREE.CanvasTexture, radius: number) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  parent.add(shadow);
}

/**
 * Sculpted 3D Investigator Character grounded at y=0 (supports male/female & custom wardrobe)
 */
export function createPlayerModel(
  textures: ProceduralTextureSet,
  castShadow: boolean,
  appearance?: CharacterAppearance
): PlayerRig {
  return buildSculptedCharacter(appearance ?? DEFAULT_MALE_APPEARANCE, {
    castShadow,
    scale: 0.86,
    contactShadowTex: textures.contactShadow,
    haloTex: textures.warmHalo,
  });
}

/**
 * Composite Ornate Pushable Walnut & Brass Cargo Chest
 */
export function createCrateModel(
  textures: ProceduralTextureSet,
  castShadow: boolean
): { group: THREE.Group; statusStrip: THREE.Mesh } {
  const group = new THREE.Group();
  addContactShadow(group, textures.contactShadow, 0.54);

  const coreMat = new THREE.MeshStandardMaterial({
    map: textures.crateWood,
    roughness: 0.62,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b14a,
    roughness: 0.26,
    metalness: 0.88,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.7, 0.76), coreMat);
  core.position.y = 0.36;
  core.castShadow = castShadow;
  core.receiveShadow = true;
  group.add(core);

  // 4 beveled gold corner brackets
  const cornerGeo = new THREE.BoxGeometry(0.11, 0.74, 0.11);
  [
    [-0.35, -0.35],
    [0.35, -0.35],
    [-0.35, 0.35],
    [0.35, 0.35],
  ].forEach(([ox, oz]) => {
    const bracket = new THREE.Mesh(cornerGeo, goldMat);
    bracket.position.set(ox, 0.37, oz);
    group.add(bracket);
  });

  // Top glowing medallion plate (turns radiant teal when seated on switch)
  const statusMat = new THREE.MeshStandardMaterial({
    color: 0xe3b14a,
    emissive: 0x6b4512,
    emissiveIntensity: 0.35,
    roughness: 0.24,
    metalness: 0.82,
  });
  const statusStrip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.36), statusMat);
  statusStrip.position.y = 0.73;
  group.add(statusStrip);

  return { group, statusStrip };
}

/**
 * Composite 3-12 part Interactive Room Prop Builder
 */
export function createRoomPropModel(
  kind: ObjectVisualKind,
  objId: string,
  widthTiles: number,
  textures: ProceduralTextureSet,
  castShadow: boolean,
  isSoftwareGl: boolean
): PropVisualRefs {
  const group = new THREE.Group();
  const dynamicParts: Record<string, THREE.Object3D> = {};

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0x6b4528,
    roughness: 0.62,
    metalness: 0.08,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3f291c,
    roughness: 0.68,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b44c,
    roughness: 0.24,
    metalness: 0.88,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3a4c66,
    roughness: 0.34,
    metalness: 0.72,
  });
  const redIronMat = new THREE.MeshStandardMaterial({
    color: 0xc2483f,
    roughness: 0.38,
    metalness: 0.65,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xefe3c8,
    roughness: 0.88,
    metalness: 0.0,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb7e4f0,
    roughness: 0.12,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.7,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 0.9,
    depthWrite: false,
  });

  addContactShadow(group, textures.contactShadow, widthTiles > 1 ? 0.9 : 0.48);

  // Subtle floor highlight ring for nearby / hovered prop
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe5a93c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(widthTiles > 1 ? 0.72 : 0.44, widthTiles > 1 ? 0.86 : 0.56, 24),
    ringMat
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.025;
  group.add(ringMesh);

  switch (kind) {
    case 'desk': {
      // Tabletop + 4 legs + open logbook + warm brass desk lamp
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.72), oakMat);
      top.position.y = 0.74;
      top.castShadow = castShadow;
      top.receiveShadow = true;
      group.add(top);

      const legGeo = new THREE.BoxGeometry(0.08, 0.72, 0.08);
      [
        [-0.38, -0.28],
        [0.38, -0.28],
        [-0.38, 0.28],
        [0.38, 0.28],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, darkWoodMat);
        leg.position.set(lx, 0.36, lz);
        group.add(leg);
      });

      const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.28), paperMat);
      book.position.set(-0.14, 0.8, 0.04);
      book.rotation.y = 0.14;
      group.add(book);

      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10), brassMat);
      lampBase.position.set(0.28, 0.83, -0.14);
      group.add(lampBase);

      const lampGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffe49c,
          emissive: 0xe5a93c,
          emissiveIntensity: 1.8,
        })
      );
      lampGlow.position.set(0.28, 0.96, -0.14);
      group.add(lampGlow);
      break;
    }

    case 'photo': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.32), darkWoodMat);
      stand.position.y = 0.425;
      stand.castShadow = castShadow;
      group.add(stand);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.06), brassMat);
      frame.position.set(0, 1.06, -0.02);
      frame.rotation.x = -0.15;
      group.add(frame);

      const canvas = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.36, 0.07),
        new THREE.MeshStandardMaterial({ color: 0x2c4356, roughness: 0.7 })
      );
      canvas.position.set(0, 1.06, -0.01);
      canvas.rotation.x = -0.15;
      group.add(canvas);
      break;
    }

    case 'clock': {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.65, 0.38), darkWoodMat);
      cabinet.position.y = 0.825;
      cabinet.castShadow = castShadow;
      group.add(cabinet);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.44), oakMat);
      crown.position.y = 1.68;
      group.add(crown);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 18), brassMat);
      bezel.position.set(0, 1.32, 0.2);
      group.add(bezel);

      const face = new THREE.Mesh(new THREE.CircleGeometry(0.19, 18), paperMat);
      face.position.set(0, 1.32, 0.205);
      group.add(face);

      const pendulum = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), brassMat);
      pendulum.rotation.x = Math.PI / 2;
      pendulum.position.set(0, 0.65, 0.2);
      group.add(pendulum);
      break;
    }

    case 'radio': {
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.7, 0.56), darkWoodMat);
      table.position.y = 0.35;
      table.castShadow = castShadow;
      group.add(table);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.36), steelMat);
      body.position.set(0, 0.88, 0);
      body.castShadow = castShadow;
      group.add(body);

      const dialMat = new THREE.MeshStandardMaterial({
        color: 0x3b1f1f,
        emissive: 0x000000,
        roughness: 0.3,
      });
      const dial = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.04), dialMat);
      dial.position.set(-0.08, 0.94, 0.18);
      group.add(dial);
      dynamicParts.dial = dial;

      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), brassMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.18, 0.84, 0.19);
      group.add(knob);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.75, 6), steelMat);
      antenna.position.set(0.22, 1.4, -0.08);
      group.add(antenna);
      break;
    }

    case 'hatch':
    case 'ladder':
    case 'stairs': {
      // Heavy 3D Watertight Bulkhead Doorframe + Ascending Stairwell + Hinged Swinging Door
      const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.28, 0.28), steelMat);
      outerFrame.position.set(0, 1.14, -0.32);
      outerFrame.castShadow = castShadow;
      group.add(outerFrame);

      // Warm glowing interior stairwell backing revealed when door swings open
      const portalMat = new THREE.MeshStandardMaterial({
        color: 0x162430,
        emissive: 0x1f6e5f,
        emissiveIntensity: 0.15,
        roughness: 0.6,
      });
      const portalBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.98, 0.14), portalMat);
      portalBack.position.set(0, 1.02, -0.36);
      group.add(portalBack);
      dynamicParts.portalBack = portalBack;

      // Ascending steel steps inside doorway
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.22), brassMat);
        step.position.set(0, 0.18 + s * 0.34, -0.22 - s * 0.04);
        group.add(step);
      }

      // Hinged Door Pivot (on left jamb so door physically swings outward when unlocked!)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.42, 1.02, -0.18);

      const doorLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 1.96, 0.1),
        new THREE.MeshStandardMaterial({
          color: 0x3b4d5e,
          roughness: 0.42,
          metalness: 0.78,
        })
      );
      doorLeaf.position.set(0.42, 0, 0);
      doorLeaf.castShadow = castShadow;
      doorPivot.add(doorLeaf);

      // Door porthole window
      const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16), brassMat);
      portRing.position.set(0.42, 0.42, 0.06);
      doorPivot.add(portRing);

      // Spoked watertight locking wheel on door leaf
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16), brassMat);
      wheel.position.set(0.42, -0.05, 0.09);
      doorPivot.add(wheel);
      dynamicParts.wheel = wheel;

      group.add(doorPivot);
      dynamicParts.doorPivot = doorPivot;

      // Overhead bulkhead status beacon lamp (Red = Locked, Emerald/Teal = Open!)
      const lampMat = new THREE.MeshStandardMaterial({
        color: 0xc94740,
        emissive: 0x9b2a24,
        emissiveIntensity: 1.4,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lampMat);
      lamp.position.set(0, 2.38, -0.14);
      group.add(lamp);
      dynamicParts.lamp = lamp;

      const doorLight = new THREE.PointLight(0x48b8a0, 0, 5.5, 1.8);
      doorLight.position.set(0, 1.5, 0.45);
      group.add(doorLight);
      dynamicParts.doorLight = doorLight;
      break;
    }

    case 'letter': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.78, 10), darkWoodMat);
      stand.position.y = 0.39;
      stand.castShadow = castShadow;
      group.add(stand);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.54), oakMat);
      top.position.y = 0.8;
      group.add(top);

      const parchment = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.28), paperMat);
      parchment.position.set(0, 0.84, 0);
      parchment.rotation.y = -0.22;
      group.add(parchment);

      const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 10), redIronMat);
      waxSeal.position.set(0.08, 0.855, 0.05);
      group.add(waxSeal);
      break;
    }

    case 'map_table': {
      const w = widthTiles * 1.0 - 0.14;
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.92), oakMat);
      top.position.y = 0.82;
      top.castShadow = castShadow;
      top.receiveShadow = true;
      group.add(top);

      const mapPlane = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.18, 0.02, 0.74),
        new THREE.MeshStandardMaterial({ map: textures.seaChart, roughness: 0.88 })
      );
      mapPlane.position.y = 0.88;
      group.add(mapPlane);

      const legGeo = new THREE.BoxGeometry(0.1, 0.8, 0.1);
      [
        [-w / 2 + 0.12, -0.34],
        [w / 2 - 0.12, -0.34],
        [-w / 2 + 0.12, 0.34],
        [w / 2 - 0.12, 0.34],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, darkWoodMat);
        leg.position.set(lx, 0.4, lz);
        group.add(leg);
      });

      const compassRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16), brassMat);
      compassRing.rotation.x = Math.PI / 2;
      compassRing.position.set(0.45, 0.9, -0.16);
      group.add(compassRing);
      break;
    }

    case 'lantern': {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.82, 8), darkWoodMat);
      ped.position.y = 0.41;
      ped.castShadow = castShadow;
      group.add(ped);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.1, 8), brassMat);
      base.position.y = 0.86;
      group.add(base);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8), glassMat);
      glass.position.y = 1.08;
      group.add(glass);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 8), brassMat);
      cap.position.y = 1.34;
      group.add(cap);

      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xffe694,
        emissive: 0xffa82b,
        emissiveIntensity: 0,
      });
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), flameMat);
      flame.position.y = 1.06;
      flame.visible = false;
      group.add(flame);
      dynamicParts.flame = flame;

      const light = new THREE.PointLight(0xffb84d, 0, 5.5, 2);
      light.position.y = 1.2;
      group.add(light);
      dynamicParts.light = light;
      break;
    }

    case 'circuit_box': {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.25, 0.34), steelMat);
      mount.position.y = 0.625;
      mount.castShadow = castShadow;
      group.add(mount);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.08), brassMat);
      panel.position.set(0, 0.9, 0.18);
      group.add(panel);
      dynamicParts.panel = panel;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0x553030,
          emissive: 0x000000,
        })
      );
      led.position.set(0, 1.32, 0.16);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'display_case': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), darkWoodMat);
      base.position.y = 0.36;
      base.castShadow = castShadow;
      group.add(base);

      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), glassMat);
      glassBox.position.y = 1.03;
      glassBox.renderOrder = 3;
      group.add(glassBox);

      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.74), brassMat);
      lid.position.y = 1.38;
      group.add(lid);

      // Glowing Blue Fresnel Lens crystal inside!
      const lens = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 1),
        new THREE.MeshStandardMaterial({
          color: 0x5ae6cf,
          emissive: 0x2fb39d,
          emissiveIntensity: 1.5,
          roughness: 0.15,
          metalness: 0.2,
        })
      );
      lens.position.y = 1.02;
      group.add(lens);
      dynamicParts.lens = lens;
      break;
    }

    case 'valve': {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.92, 10), steelMat);
      pipe.position.y = 0.46;
      pipe.castShadow = castShadow;
      group.add(pipe);

      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), brassMat);
      flange.position.y = 0.82;
      group.add(flange);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.y = 0.98;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), redIronMat);
      rim.rotation.x = Math.PI / 2;
      wheelGroup.add(rim);

      const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.05), redIronMat);
      wheelGroup.add(spoke1);
      const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.5), redIronMat);
      wheelGroup.add(spoke2);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 10), brassMat);
      wheelGroup.add(hub);

      group.add(wheelGroup);
      dynamicParts.wheel = wheelGroup;
      break;
    }

    case 'diagram': {
      const easel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.35, 0.14), steelMat);
      easel.position.y = 0.675;
      easel.castShadow = castShadow;
      group.add(easel);

      const blueprint = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.68, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x1d405e, roughness: 0.7 })
      );
      blueprint.position.set(0, 0.94, 0.08);
      group.add(blueprint);
      break;
    }

    case 'tape_recorder': {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.56), darkWoodMat);
      crate.position.y = 0.34;
      crate.castShadow = castShadow;
      group.add(crate);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.44), steelMat);
      deck.position.y = 0.77;
      group.add(deck);

      const reelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14);
      const reelL = new THREE.Mesh(reelGeo, brassMat);
      reelL.position.set(-0.15, 0.88, -0.02);
      group.add(reelL);
      const reelR = new THREE.Mesh(reelGeo, brassMat);
      reelR.position.set(0.15, 0.88, -0.02);
      group.add(reelR);
      dynamicParts.reelL = reelL;
      dynamicParts.reelR = reelR;
      break;
    }

    case 'gear_box': {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.28, 0.68), steelMat);
      housing.position.y = 0.64;
      housing.castShadow = castShadow;
      group.add(housing);

      const g1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 12), brassMat);
      g1.position.set(-0.12, 0.86, 0.36);
      group.add(g1);
      const g2 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 10), brassMat);
      g2.position.set(0.18, 0.62, 0.36);
      group.add(g2);
      dynamicParts.gear1 = g1;
      dynamicParts.gear2 = g2;
      break;
    }

    case 'emitter': {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.9, 10), brassMat);
      ped.position.y = 0.45;
      ped.castShadow = castShadow;
      group.add(ped);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 12), steelMat);
      barrel.rotation.z = -Math.PI / 2;
      barrel.position.set(0.1, 1.05, 0);
      group.add(barrel);

      const lensGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfff5cf,
          emissive: 0xf4c152,
          emissiveIntensity: 2.5,
        })
      );
      lensGlow.position.set(0.32, 1.05, 0);
      group.add(lensGlow);
      break;
    }

    case 'fresnel': {
      const isCrown = objId === 'fresnel_crown';
      // Tiered dark-slate octagonal sanctuary plinth with twin gold collars
      const baseTier = new THREE.Mesh(
        new THREE.CylinderGeometry(isCrown ? 0.66 : 0.56, isCrown ? 0.74 : 0.64, 0.2, 8),
        steelMat
      );
      baseTier.position.y = 0.1;
      baseTier.castShadow = castShadow;
      baseTier.receiveShadow = true;
      group.add(baseTier);

      const baseGoldTrim = new THREE.Mesh(
        new THREE.TorusGeometry(isCrown ? 0.68 : 0.58, 0.032, 8, 24),
        brassMat
      );
      baseGoldTrim.rotation.x = Math.PI / 2;
      baseGoldTrim.position.y = 0.21;
      group.add(baseGoldTrim);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(isCrown ? 0.46 : 0.4, isCrown ? 0.56 : 0.48, 0.56, 8),
        steelMat
      );
      plinth.position.y = 0.46;
      plinth.castShadow = castShadow;
      group.add(plinth);

      // Ornate crystal & brushed-gold chalice vessel (hero centerpiece matching reference)
      const chaliceStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.3, 0.28, 8),
        brassMat
      );
      chaliceStem.position.y = 0.84;
      group.add(chaliceStem);

      const chaliceCup = new THREE.Mesh(
        new THREE.CylinderGeometry(isCrown ? 0.44 : 0.36, 0.24, 0.56, 8),
        new THREE.MeshStandardMaterial({
          color: 0xc2f5ff,
          emissive: 0x3ec8f0,
          emissiveIntensity: 0.85,
          roughness: 0.14,
          metalness: 0.18,
          transparent: true,
          opacity: 0.88,
        })
      );
      chaliceCup.position.y = 1.24;
      group.add(chaliceCup);

      const rimGoldTop = new THREE.Mesh(
        new THREE.TorusGeometry(isCrown ? 0.45 : 0.37, 0.042, 8, 8),
        brassMat
      );
      rimGoldTop.rotation.x = Math.PI / 2;
      rimGoldTop.position.y = 1.52;
      group.add(rimGoldTop);

      const rimGoldMid = new THREE.Mesh(
        new THREE.TorusGeometry(isCrown ? 0.34 : 0.29, 0.034, 8, 8),
        brassMat
      );
      rimGoldMid.rotation.x = Math.PI / 2;
      rimGoldMid.position.y = 1.02;
      group.add(rimGoldMid);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xdffbff,
        emissive: 0x58dcff,
        emissiveIntensity: 1.4,
        roughness: 0.12,
        metalness: 0.2,
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(isCrown ? 0.3 : 0.26, 1), coreMat);
      core.position.y = 1.3;
      group.add(core);
      dynamicParts.core = core;

      // Luminous concentric cyan runic floor disc
      const runePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(isCrown ? 4.3 : 2.8, isCrown ? 4.3 : 2.8),
        new THREE.MeshBasicMaterial({
          map: textures.runeRing,
          color: 0x9ef4ff,
          transparent: true,
          opacity: isCrown ? 0.92 : 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      runePlane.rotation.x = -Math.PI / 2;
      runePlane.position.y = 0.035;
      group.add(runePlane);
      dynamicParts.runePlane = runePlane;

      if (isCrown) {
        // Floor 20 Exclusive: 3 Luminous Cyan-Gold Concentric Astronomical Rings + Volumetric Sky Beam
        const radii = [0.92, 1.26, 1.62];
        radii.forEach((rad, rIdx) => {
          const rGroup = new THREE.Group();
          rGroup.position.y = 0.72 + rIdx * 0.08;
          const rMat = new THREE.MeshStandardMaterial({
            color: 0xc2f6ff,
            emissive: 0x42c9f2,
            emissiveIntensity: 1.15,
            roughness: 0.18,
            metalness: 0.65,
          });
          const torus = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.042, 8, 36), rMat);
          torus.rotation.x = Math.PI / 2;
          rGroup.add(torus);

          const notch = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.1, 0),
            new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: 0x6ef4ff,
              emissiveIntensity: 2.1,
            })
          );
          notch.position.set(0, 0, -rad);
          rGroup.add(notch);
          group.add(rGroup);
          dynamicParts[`astroRing${rIdx}`] = rGroup;
          dynamicParts[`astroTorus${rIdx}`] = torus;
        });

        // Layered volumetric cyan sky beam (outer soft gradient sheath + bright inner pillar)
        const beamGroup = new THREE.Group();
        const outerBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.56, 12, 20, 1, true),
          new THREE.MeshBasicMaterial({
            map: textures.beamGradient,
            color: 0x92ecff,
            transparent: true,
            opacity: 0.62,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        outerBeam.position.y = 6.9;
        beamGroup.add(outerBeam);

        const innerBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.28, 12, 16, 1, true),
          new THREE.MeshBasicMaterial({
            map: textures.beamGradient,
            color: 0xe6fdff,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        innerBeam.position.y = 6.9;
        beamGroup.add(innerBeam);

        beamGroup.visible = true;
        group.add(beamGroup);
        dynamicParts.skyBeam = beamGroup;
      }

      const prismLight = new THREE.PointLight(0x66e4ff, isCrown ? 6.5 : 1.5, 16, 1.5);
      prismLight.position.y = 1.65;
      group.add(prismLight);
      dynamicParts.prismLight = prismLight;
      break;
    }

    case 'mirror': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.65, 10), steelMat);
      base.position.y = 0.325;
      base.castShadow = castShadow;
      group.add(base);

      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 8, 18), brassMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.08;
      group.add(baseRing);

      const pivot = new THREE.Group();
      pivot.position.y = 1.05;

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.08), brassMat);
      pivot.add(bezel);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.56, 0.1),
        new THREE.MeshStandardMaterial({
          color: 0xdff6ff,
          roughness: 0.08,
          metalness: 0.95,
        })
      );
      pivot.add(glass);

      group.add(pivot);
      dynamicParts.pivot = pivot;
      break;
    }

    case 'keeper_box': {
      // Ornate dark-walnut & gold reliquary chest (matching foreground chest in reference)
      const chestMat = new THREE.MeshStandardMaterial({
        map: textures.crateWood,
        roughness: 0.52,
        metalness: 0.1,
      });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.38, 0.48), chestMat);
      chest.position.y = 0.19;
      chest.castShadow = castShadow;
      chest.receiveShadow = true;
      group.add(chest);

      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.52), oakMat);
      lid.position.y = 0.4;
      group.add(lid);

      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.54), brassMat);
      rim.position.y = 0.36;
      group.add(rim);

      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), brassMat);
      diamond.scale.set(1.1, 0.45, 1.1);
      diamond.position.set(0, 0.45, 0);
      group.add(diamond);

      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), brassMat);
      clasp.position.set(0, 0.28, 0.25);
      group.add(clasp);
      break;
    }

    case 'telegraph': {
      // Ornate gilded wooden-and-gold chest console resting on a circular gold-trimmed sanctuary disc
      const padBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.68, 0.08, 20),
        steelMat
      );
      padBase.position.y = 0.04;
      padBase.receiveShadow = true;
      group.add(padBase);

      const padGoldRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.036, 8, 24),
        brassMat
      );
      padGoldRim.rotation.x = Math.PI / 2;
      padGoldRim.position.y = 0.08;
      group.add(padGoldRim);

      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.62, 0.62),
        new THREE.MeshStandardMaterial({
          map: textures.crateWood,
          roughness: 0.52,
          metalness: 0.1,
        })
      );
      desk.position.y = 0.39;
      desk.castShadow = castShadow;
      group.add(desk);

      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.07, 0.66), brassMat);
      topFrame.position.y = 0.72;
      group.add(topFrame);

      const topGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.03, 0.42),
        new THREE.MeshStandardMaterial({
          color: 0xffe6a6,
          emissive: 0xe5a93c,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      topGlow.position.y = 0.76;
      group.add(topGlow);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff0ba,
          emissive: 0xf4bd4f,
          emissiveIntensity: 1.4,
        })
      );
      beacon.position.set(0, 0.88, 0);
      group.add(beacon);
      dynamicParts.beacon = beacon;
      break;
    }

    case 'pillar': {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), steelMat);
      foot.position.y = 0.07;
      foot.castShadow = castShadow;
      group.add(foot);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.2, 10), steelMat);
      shaft.position.y = 1.24;
      shaft.castShadow = castShadow;
      group.add(shaft);

      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 12), brassMat);
      band1.rotation.x = Math.PI / 2;
      band1.position.y = 0.75;
      group.add(band1);

      const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 12), brassMat);
      band2.rotation.x = Math.PI / 2;
      band2.position.y = 1.65;
      group.add(band2);
      break;
    }

    case 'scale_station': {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.62), oakMat);
      counter.position.y = 0.36;
      counter.castShadow = castShadow;
      group.add(counter);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.62, 10), brassMat);
      post.position.y = 1.03;
      group.add(post);

      const beam = new THREE.Group();
      beam.position.y = 1.3;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.06), brassMat);
      beam.add(bar);

      [-0.32, 0.32].forEach((px) => {
        const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.04, 12), brassMat);
        pan.position.set(px, -0.18, 0);
        beam.add(pan);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), steelMat);
        rod.position.set(px, -0.09, 0);
        beam.add(rod);
      });
      group.add(beam);
      dynamicParts.beam = beam;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x5c3630, emissive: 0x000000 })
      );
      led.position.set(0, 0.76, 0.32);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'antenna_tower': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.45, 10), steelMat);
      base.position.y = 0.225;
      base.castShadow = castShadow;
      group.add(base);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.35, 8), brassMat);
      mast.position.y = 1.12;
      mast.castShadow = castShadow;
      group.add(mast);

      const coilGroup = new THREE.Group();
      coilGroup.position.y = 1.25;
      [0, 0.22, -0.22].forEach((cy, i) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24 - i * 0.03, 0.028, 8, 16), brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = cy;
        coilGroup.add(ring);
      });
      group.add(coilGroup);
      dynamicParts.coil = coilGroup;

      const orbMat = new THREE.MeshStandardMaterial({
        color: 0x627588,
        emissive: 0x000000,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), orbMat);
      orb.position.y = 1.85;
      group.add(orb);
      dynamicParts.orb = orb;
      break;
    }

    case 'wave_console': {
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 0.64), steelMat);
      cabinet.position.y = 0.425;
      cabinet.castShadow = castShadow;
      group.add(cabinet);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.46), darkWoodMat);
      hood.position.set(0, 1.08, -0.05);
      group.add(hood);

      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.32, 0.05),
        new THREE.MeshStandardMaterial({
          color: 0x183834,
          emissive: 0x227060,
          emissiveIntensity: 0.5,
          roughness: 0.25,
        })
      );
      screen.position.set(0, 1.08, 0.18);
      group.add(screen);
      dynamicParts.screen = screen;

      [-0.25, 0, 0.25].forEach((kx) => {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), brassMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(kx, 0.78, 0.33);
        group.add(knob);
      });
      break;
    }

    case 'vent_fan': {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.46), steelMat);
      housing.position.y = 0.48;
      housing.castShadow = castShadow;
      group.add(housing);

      const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 16), brassMat);
      shroud.position.set(0, 0.62, 0.24);
      group.add(shroud);

      const blades = new THREE.Group();
      blades.position.set(0, 0.62, 0.25);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: objId === 'fan_1' ? 0xc94740 : objId === 'fan_2' ? 0xe5a93c : 0x48b8a0,
        roughness: 0.35,
        metalness: 0.55,
      });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.03), bladeMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.03), bladeMat);
      blades.add(b1, b2);
      group.add(blades);
      dynamicParts.blades = blades;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x523030, emissive: 0x000000 })
      );
      led.position.set(0, 1.02, 0.14);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'chem_bench': {
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.68), darkWoodMat);
      table.position.y = 0.39;
      table.castShadow = castShadow;
      group.add(table);

      const slateTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.06, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x273545, roughness: 0.45, metalness: 0.2 })
      );
      slateTop.position.y = 0.81;
      group.add(slateTop);

      const beakerSpecs = [
        { x: -0.28, r: 0.11, h: 0.36, color: 0x4be6c8 },
        { x: 0.02, r: 0.09, h: 0.28, color: 0xf4c152 },
        { x: 0.28, r: 0.075, h: 0.22, color: 0x82b8ff },
      ];
      beakerSpecs.forEach((b, idx) => {
        const vessel = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, b.h, 12), glassMat);
        vessel.position.set(b.x, 0.84 + b.h / 2, 0);
        vessel.renderOrder = 3;
        group.add(vessel);

        const liquid = new THREE.Mesh(
          new THREE.CylinderGeometry(b.r * 0.82, b.r * 0.82, b.h * 0.65, 10),
          new THREE.MeshStandardMaterial({
            color: b.color,
            emissive: b.color,
            emissiveIntensity: 0.9,
            roughness: 0.2,
          })
        );
        liquid.position.set(b.x, 0.84 + b.h * 0.33, 0);
        group.add(liquid);
        if (idx === 0) dynamicParts.liquid = liquid;
      });
      break;
    }

    case 'breaker_switch': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.18, 0.32), steelMat);
      box.position.y = 0.59;
      box.castShadow = castShadow;
      group.add(box);

      const leverPivot = new THREE.Group();
      leverPivot.position.set(0, 0.82, 0.16);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), brassMat);
      arm.position.y = 0.14;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 8), redIronMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.y = 0.32;
      leverPivot.add(arm, handle);
      group.add(leverPivot);
      dynamicParts.lever = leverPivot;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xe05248, emissive: 0xa62620, emissiveIntensity: 1.5 })
      );
      led.position.set(0, 1.24, 0.12);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'vault_door': {
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.58, 0.78), steelMat);
      casing.position.y = 0.79;
      casing.castShadow = castShadow;
      group.add(casing);

      const faceRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 20), brassMat);
      faceRing.position.set(0, 0.86, 0.41);
      group.add(faceRing);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 0.86, 0.46);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 16), brassMat);
      const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), brassMat);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), brassMat);
      wheelGroup.add(rim, sp1, sp2);
      group.add(wheelGroup);
      dynamicParts.wheel = wheelGroup;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xc94740, emissive: 0x9b2a24, emissiveIntensity: 1.3 })
      );
      led.position.set(0, 1.44, 0.4);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'brass_bell': {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.48, 0.1), darkWoodMat);
      legL.position.set(-0.34, 0.74, 0);
      legL.castShadow = castShadow;
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.48, 0.1), darkWoodMat);
      legR.position.set(0.34, 0.74, 0);
      legR.castShadow = castShadow;
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.14), oakMat);
      crossBeam.position.set(0, 1.48, 0);
      group.add(legL, legR, crossBeam);

      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 1.42, 0);
      const bellBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.28, 0.42, 14),
        new THREE.MeshStandardMaterial({
          color: 0xdca43f,
          emissive: 0x000000,
          roughness: 0.24,
          metalness: 0.9,
        })
      );
      bellBody.position.y = -0.26;
      bellBody.castShadow = castShadow;
      bellPivot.add(bellBody);

      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), steelMat);
      clapper.position.y = -0.46;
      bellPivot.add(clapper);

      group.add(bellPivot);
      dynamicParts.bellPivot = bellPivot;
      dynamicParts.bellBody = bellBody;
      break;
    }

    case 'plaque_altar': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.88, 8), steelMat);
      base.position.y = 0.44;
      base.castShadow = castShadow;
      group.add(base);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), brassMat);
      frame.position.y = 0.94;
      group.add(frame);

      const tablet = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.06, 0.6),
        new THREE.MeshStandardMaterial({
          color: 0x26384d,
          emissive: 0x000000,
          roughness: 0.35,
          metalness: 0.7,
        })
      );
      tablet.position.y = 1.02;
      group.add(tablet);
      dynamicParts.tablet = tablet;
      break;
    }

    /* -------- FLOORS 10-20 UNIQUE COMPOSITE 3D PROPS -------- */
    case 'battery_cell': {
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 0.56), steelMat);
      casing.position.y = 0.44;
      casing.castShadow = castShadow;
      group.add(casing);

      [-0.18, 0.18].forEach((tx) => {
        const term = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8), brassMat);
        term.position.set(tx, 0.96, 0);
        group.add(term);
      });

      const chargeBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.18, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0x3b4d5e,
          emissive: 0x000000,
          roughness: 0.25,
        })
      );
      chargeBar.position.set(0, 0.56, 0.29);
      group.add(chargeBar);
      dynamicParts.chargeBar = chargeBar;
      break;
    }

    case 'morse_console': {
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.74, 0.62), oakMat);
      table.position.y = 0.37;
      table.castShadow = castShadow;
      group.add(table);

      const keyer = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.32), brassMat);
      keyer.position.set(-0.12, 0.8, 0.05);
      group.add(keyer);

      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0xffd778,
          emissive: 0xe5a93c,
          emissiveIntensity: 0.6,
        })
      );
      lamp.position.set(0.24, 0.96, -0.06);
      group.add(lamp);
      dynamicParts.lamp = lamp;
      break;
    }

    case 'stone_altar': {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.38, 0.36),
        new THREE.MeshStandardMaterial({ color: 0x465566, roughness: 0.85, metalness: 0.1 })
      );
      slab.position.y = 0.69;
      slab.castShadow = castShadow;
      group.add(slab);

      const rune = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.72, 0.04),
        new THREE.MeshStandardMaterial({
          color: 0x5ae6cf,
          emissive: 0x2a8f7b,
          emissiveIntensity: 1.1,
        })
      );
      rune.position.set(0, 0.82, 0.19);
      group.add(rune);
      break;
    }

    case 'prism_filter': {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.78, 8), steelMat);
      ped.position.y = 0.39;
      ped.castShadow = castShadow;
      group.add(ped);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 18), brassMat);
      ring.position.y = 1.18;
      group.add(ring);

      const col =
        objId === 'filter_red' ? 0xf05656 : objId === 'filter_green' ? 0x4ee68c : 0x52a8ff;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.1,
          roughness: 0.15,
        })
      );
      crystal.position.y = 1.18;
      group.add(crystal);
      dynamicParts.crystal = crystal;
      break;
    }

    case 'rgb_mixer': {
      const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.84, 0.72), steelMat);
      consoleBody.position.y = 0.42;
      consoleBody.castShadow = castShadow;
      group.add(consoleBody);

      const dish = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), brassMat);
      dish.rotation.x = Math.PI / 2;
      dish.position.y = 0.9;
      group.add(dish);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x5ae6cf,
          emissiveIntensity: 0.8,
          roughness: 0.15,
        })
      );
      orb.position.y = 1.14;
      group.add(orb);
      dynamicParts.orb = orb;
      break;
    }

    case 'cipher_pedestal': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.86, 10), darkWoodMat);
      stand.position.y = 0.43;
      stand.castShadow = castShadow;
      group.add(stand);

      const discGroup = new THREE.Group();
      discGroup.position.y = 0.94;
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), brassMat);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 18), steelMat);
      discGroup.add(outer, inner);
      group.add(discGroup);
      dynamicParts.disc = discGroup;
      break;
    }

    case 'sonar_buoy': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.62, 10), steelMat);
      base.position.y = 0.31;
      base.castShadow = castShadow;
      group.add(base);

      const dishGroup = new THREE.Group();
      dishGroup.position.y = 0.94;
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 12), brassMat);
      dish.rotation.x = Math.PI * 0.7;
      dishGroup.add(dish);
      group.add(dishGroup);
      dynamicParts.dish = dishGroup;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x48b8a0, emissive: 0x000000 })
      );
      led.position.y = 1.24;
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'radar_table': {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.82, 16), steelMat);
      ped.position.y = 0.41;
      ped.castShadow = castShadow;
      group.add(ped);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 22), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.84;
      group.add(rim);

      const screen = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20),
        new THREE.MeshStandardMaterial({
          color: 0x10382a,
          emissive: 0x1e7d58,
          emissiveIntensity: 0.9,
          roughness: 0.25,
        })
      );
      screen.position.y = 0.84;
      group.add(screen);

      const sweep = new THREE.Group();
      sweep.position.y = 0.88;
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.025, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x7effc8 })
      );
      arm.position.x = 0.19;
      sweep.add(arm);
      group.add(sweep);
      dynamicParts.sweep = sweep;
      break;
    }

    case 'pressure_panel': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.38, 0.42), steelMat);
      body.position.y = 0.69;
      body.castShadow = castShadow;
      group.add(body);

      [-0.26, 0, 0.26].forEach((gx) => {
        const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), brassMat);
        gauge.rotation.x = Math.PI / 2;
        gauge.position.set(gx, 1.05, 0.22);
        group.add(gauge);
      });

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd94c45, emissive: 0x992620, emissiveIntensity: 1.4 })
      );
      led.position.set(0, 1.44, 0.1);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'war_table': {
      const w = widthTiles * 1.0 - 0.12;
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.96), oakMat);
      top.position.y = 0.82;
      top.castShadow = castShadow;
      group.add(top);

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.18, 0.03, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x183047, roughness: 0.5, metalness: 0.2 })
      );
      board.position.y = 0.89;
      group.add(board);

      // 5 miniature ship tokens resting on the tactical war table
      [-0.55, -0.22, 0.1, 0.35, 0.6].forEach((sx, i) => {
        const piece = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), i === 0 ? redIronMat : brassMat);
        piece.position.set(sx, 0.99, (i % 2 === 0 ? -0.18 : 0.18));
        group.add(piece);
      });

      const legGeo = new THREE.BoxGeometry(0.11, 0.8, 0.11);
      [
        [-w / 2 + 0.12, -0.34],
        [w / 2 - 0.12, -0.34],
        [-w / 2 + 0.12, 0.34],
        [w / 2 - 0.12, 0.34],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, darkWoodMat);
        leg.position.set(lx, 0.4, lz);
        group.add(leg);
      });
      break;
    }

    case 'capacitor_coil': {
      const colors = [0xf4c152, 0x48e5cc, 0xeb685e, 0x9b7bf7];
      const idx = Number(objId.split('_')[1] ?? 0) % 4;
      const cHex = colors[idx];

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.45, 10), steelMat);
      base.position.y = 0.225;
      base.castShadow = castShadow;
      group.add(base);

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 1.0, 12),
        new THREE.MeshStandardMaterial({
          color: cHex,
          emissive: cHex,
          emissiveIntensity: 0.7,
          roughness: 0.25,
        })
      );
      core.position.y = 0.95;
      group.add(core);
      dynamicParts.core = core;

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 16), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.48;
      group.add(ring);
      dynamicParts.ring = ring;
      break;
    }

    case 'pulse_console': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 0.66), steelMat);
      body.position.y = 0.44;
      body.castShadow = castShadow;
      group.add(body);

      const padColors = [0xf4c152, 0x48e5cc, 0xeb685e, 0x9b7bf7];
      [
        [-0.18, -0.14],
        [0.18, -0.14],
        [-0.18, 0.14],
        [0.18, 0.14],
      ].forEach(([px, pz], i) => {
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.08, 0.2),
          new THREE.MeshStandardMaterial({
            color: padColors[i],
            emissive: padColors[i],
            emissiveIntensity: 0.8,
          })
        );
        pad.position.set(px, 0.92, pz);
        group.add(pad);
      });
      break;
    }

    case 'hanoi_pedestal': {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.78, 12), darkWoodMat);
      table.position.y = 0.39;
      table.castShadow = castShadow;
      group.add(table);

      const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.42), oakMat);
      board.position.y = 0.82;
      group.add(board);

      [-0.3, 0, 0.3].forEach((px, pIdx) => {
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8), brassMat);
        peg.position.set(px, 1.08, 0);
        group.add(peg);
        if (pIdx === 0) {
          // 4 stacked bronze discs on peg A
          [0.16, 0.13, 0.1, 0.075].forEach((r, dIdx) => {
            const disc = new THREE.Mesh(
              new THREE.CylinderGeometry(r, r, 0.07, 14),
              dIdx % 2 === 0 ? brassMat : steelMat
            );
            disc.position.set(px, 0.9 + dIdx * 0.075, 0);
            group.add(disc);
          });
        }
      });
      break;
    }

    case 'gem_vault': {
      const safe = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.54, 0.72), steelMat);
      safe.position.y = 0.77;
      safe.castShadow = castShadow;
      group.add(safe);

      const gemColors = [0x48e5cc, 0xf4c152, 0xe85353, 0xa078ff];
      gemColors.forEach((gc, idx) => {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.085, 0),
          new THREE.MeshStandardMaterial({
            color: gc,
            emissive: gc,
            emissiveIntensity: 1.2,
          })
        );
        gem.position.set(-0.27 + idx * 0.18, 1.15, 0.38);
        group.add(gem);
      });

      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 16), brassMat);
      wheel.position.set(0, 0.68, 0.38);
      group.add(wheel);
      dynamicParts.wheel = wheel;

      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd94c45, emissive: 0x9b2a24, emissiveIntensity: 1.3 })
      );
      led.position.set(0, 1.44, 0.37);
      group.add(led);
      dynamicParts.led = led;
      break;
    }

    case 'astro_pedestal': {
      // Sculpted tiered slate-and-gold pedestal with luminous golden crosshair armillary orb
      const plinthBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.48, 0.16, 16),
        steelMat
      );
      plinthBase.position.y = 0.08;
      plinthBase.castShadow = castShadow;
      plinthBase.receiveShadow = true;
      group.add(plinthBase);

      const lowerGoldBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.41, 0.028, 8, 20),
        brassMat
      );
      lowerGoldBand.rotation.x = Math.PI / 2;
      lowerGoldBand.position.y = 0.17;
      group.add(lowerGoldBand);

      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.66, 16), steelMat);
      col.position.y = 0.5;
      col.castShadow = castShadow;
      group.add(col);

      const upperCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.34, 0.1, 16),
        steelMat
      );
      upperCap.position.y = 0.86;
      group.add(upperCap);

      const upperGoldBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.37, 0.032, 8, 20),
        brassMat
      );
      upperGoldBand.rotation.x = Math.PI / 2;
      upperGoldBand.position.y = 0.9;
      group.add(upperGoldBand);

      const armillary = new THREE.Group();
      armillary.position.y = 1.24;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 20), brassMat);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 20), brassMat);
      r2.rotation.y = Math.PI / 2;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.045), brassMat);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.045), brassMat);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfffcf0,
          emissive: 0xffc852,
          emissiveIntensity: 2.3,
        })
      );
      const orbHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.warmHalo,
          color: 0xffdb8a,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      orbHalo.scale.set(0.85, 0.85, 1);
      armillary.add(r1, r2, crossH, crossV, orb, orbHalo);
      group.add(armillary);
      dynamicParts.armillary = armillary;
      break;
    }
  }

  // Floating 3D Objective Guide Diamond (visible when this prop is the current mission target)
  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf7d06b,
      emissive: 0xe5a93c,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  beaconMesh.position.y = kind === 'hatch' || kind === 'ladder' || kind === 'stairs' ? 2.68 : 1.78;
  beaconMesh.visible = false;
  group.add(beaconMesh);

  // Invisible simplified proxy bounding box for high-performance raycasting
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(widthTiles * 0.96, 2.2, 0.96),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.1;
  hitProxy.userData = { objId };
  group.add(hitProxy);

  return { group, hitProxy, ringMesh, beaconMesh, dynamicParts };
}

