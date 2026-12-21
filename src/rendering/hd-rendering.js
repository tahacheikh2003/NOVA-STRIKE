import Phaser from '../lib/phaser.js';

// Keep gameplay, input and cameras in the original 450 x 640 logical coordinate space.
export const HD_RENDER_SCALE = 3;

export function installHdRendering(game) {
  const resize = () => {
    game.canvas.width = Math.round(game.scale.width * HD_RENDER_SCALE);
    game.canvas.height = Math.round(game.scale.height * HD_RENDER_SCALE);
    game.renderer.resize(game.canvas.width, game.canvas.height);
  };
  game.scale.on(Phaser.Scale.Events.RESIZE, resize);
  resize();

  const prepareText = (objects) => {
    objects.forEach((object) => {
      if (object instanceof Phaser.GameObjects.Text && object.style.resolution !== HD_RENDER_SCALE) {
        object.setResolution(HD_RENDER_SCALE);
        object.frame.source.resolution = HD_RENDER_SCALE;
      }
      if (object instanceof Phaser.GameObjects.Container) prepareText(object.list);
    });
  };

  game.renderer.on(Phaser.Renderer.Events.RENDER, (scene, camera) => {
    prepareText(scene.children.list);
    game.renderer.gameContext.setTransform(HD_RENDER_SCALE, 0, 0, HD_RENDER_SCALE, 0, 0);
    // Scale only the rendering matrix, then restore it before input/world queries run.
    const matrix = camera.matrix;
    const original = [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];
    matrix.setTransform(...original.map((value) => value * HD_RENDER_SCALE));
    camera.once(Phaser.Cameras.Scene2D.Events.POST_RENDER, () => matrix.setTransform(...original));
  });
  game.events.once(Phaser.Core.Events.DESTROY, () => game.scale.off(Phaser.Scale.Events.RESIZE, resize));
}

// HD source pixels remain independent of sprite size and physics-body dimensions.
export function configureHdTextures(scene) {
  const pack = scene.cache.json.get('hd_texture_metadata');
  Object.entries(pack).forEach(([key, { resolution, width, height }]) => {
    const texture = scene.textures.get(key);
    texture.source.forEach((source) => { source.resolution = resolution; });
    texture.getFrameNames(true).forEach((name) => {
      texture.get(name).setTrim(width, height, 0, 0, width, height);
    });
  });
}
