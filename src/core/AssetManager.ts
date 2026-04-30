import { Texture, TextureLoader } from 'three';

/**
 * AssetManager — central hub for loading and retrieving game assets.
 * Currently a stub; textures and other assets are stored in-memory.
 */
export class AssetManager {
  private textures = new Map<string, Texture>();
  private loader = new TextureLoader();

  /**
   * Load all base assets. Returns a resolved promise in this stub.
   */
  async load(): Promise<void> {
    // Stub: no assets to load yet.
    return Promise.resolve();
  }

  /**
   * Retrieve a previously loaded texture by logical name.
   */
  getTexture(name: string): Texture | undefined {
    return this.textures.get(name);
  }

  /**
   * Load a single texture from a path and store it under a logical name.
   */
  async loadTexture(name: string, path: string): Promise<void> {
    const texture = await this.loader.loadAsync(path);
    this.textures.set(name, texture);
  }
}
