import { _decorator, Color, Component, Graphics, Label, Node, UITransform, Vec3 } from 'cc';
import { LEVEL_COLORS, TILE_RADIUS } from '../core/Constants';
import { FusionConnection, Tile } from '../core/Types';

const { ccclass } = _decorator;

function colorFromHex(hex: string): Color {
  const normalized = hex.replace('#', '');
  const value = parseInt(normalized, 16);
  return new Color((value >> 16) & 255, (value >> 8) & 255, value & 255, 255);
}

function drawRoundRect(graphics: Graphics, x: number, y: number, width: number, height: number, radius: number): void {
  graphics.roundRect(x, y, width, height, radius);
}

@ccclass('TileView')
export class TileView extends Component {
  private graphics: Graphics | null = null;
  private labelNode: Node | null = null;

  onLoad(): void {
    this.graphics = this.getComponent(Graphics) || this.node.addComponent(Graphics);
  }

  render(tile: Tile, size: number, connections?: FusionConnection): void {
    const transform = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    transform.setContentSize(size, size);
    if (!this.graphics) {
      this.graphics = this.getComponent(Graphics) || this.node.addComponent(Graphics);
    }

    this.node.removeAllChildren();
    this.graphics.clear();

    if (tile.kind === 'island') {
      this.drawIsland(tile, size, connections);
      this.drawLevel(tile, size);
      if (tile.hasShelter) {
        this.drawShelter(size);
      }
      if (tile.disciples.length > 0) {
        this.drawDisciples(tile, size);
      }
      return;
    }

    if (tile.kind === 'obstacle') {
      this.drawRock(size);
    }
  }

  private drawIsland(tile: Tile, size: number, connections?: FusionConnection): void {
    if (!this.graphics) {
      return;
    }
    const color = colorFromHex(LEVEL_COLORS[tile.level] || LEVEL_COLORS[1]);
    const half = size / 2;
    const inset = 4;
    const x = -half + inset;
    const y = -half + inset;
    const width = size - inset * 2;
    const height = size - inset * 2;

    this.graphics.fillColor = color;
    drawRoundRect(this.graphics, x, y, width, height, TILE_RADIUS);
    this.graphics.fill();

    if (connections) {
      this.graphics.fillColor = color;
      if (connections.left) this.graphics.rect(-half, y + TILE_RADIUS, TILE_RADIUS + inset, height - TILE_RADIUS * 2);
      if (connections.right) this.graphics.rect(half - TILE_RADIUS - inset, y + TILE_RADIUS, TILE_RADIUS + inset, height - TILE_RADIUS * 2);
      if (connections.top) this.graphics.rect(x + TILE_RADIUS, half - TILE_RADIUS - inset, width - TILE_RADIUS * 2, TILE_RADIUS + inset);
      if (connections.bottom) this.graphics.rect(x + TILE_RADIUS, -half, width - TILE_RADIUS * 2, TILE_RADIUS + inset);
      this.graphics.fill();
    }

    this.graphics.fillColor = new Color(255, 255, 255, 70);
    drawRoundRect(this.graphics, x + 10, y + height * 0.2, width - 20, height * 0.22, 12);
    this.graphics.fill();
  }

  private drawLevel(tile: Tile, size: number): void {
    this.labelNode = new Node('LevelLabel');
    const label = this.labelNode.addComponent(Label);
    label.string = `${tile.level}`;
    label.fontSize = 22;
    label.lineHeight = 24;
    label.color = new Color(47, 77, 82, 210);
    this.labelNode.setPosition(new Vec3(-size * 0.28, size * 0.24, 0));
    this.node.addChild(this.labelNode);
  }

  private drawShelter(size: number): void {
    const node = new Node('Shelter');
    const graphics = node.addComponent(Graphics);
    const houseWidth = size * 0.5;
    const houseHeight = size * 0.42;
    graphics.fillColor = new Color(151, 101, 58, 255);
    graphics.roundRect(-houseWidth / 2, -houseHeight / 2, houseWidth, houseHeight * 0.7, 6);
    graphics.fill();
    graphics.fillColor = new Color(255, 214, 102, 255);
    graphics.moveTo(-houseWidth * 0.58, -houseHeight * 0.04);
    graphics.lineTo(0, houseHeight * 0.46);
    graphics.lineTo(houseWidth * 0.58, -houseHeight * 0.04);
    graphics.close();
    graphics.fill();
    graphics.fillColor = new Color(104, 70, 47, 255);
    graphics.roundRect(-houseWidth * 0.1, -houseHeight * 0.5, houseWidth * 0.2, houseHeight * 0.35, 3);
    graphics.fill();
    node.setPosition(new Vec3(0, -size * 0.02, 0));
    this.node.addChild(node);
  }

  private drawDisciples(tile: Tile, size: number): void {
    const node = new Node('Disciple');
    const graphics = node.addComponent(Graphics);
    const count = tile.disciples.length;
    graphics.fillColor = new Color(255, 238, 208, 255);
    graphics.circle(0, size * 0.1, size * 0.1);
    graphics.fill();
    graphics.fillColor = new Color(120, 167, 255, 255);
    graphics.roundRect(-size * 0.11, -size * 0.13, size * 0.22, size * 0.22, 8);
    graphics.fill();
    node.setPosition(new Vec3(size * 0.24, size * 0.15, 0));
    this.node.addChild(node);

    if (count > 3) {
      const bubble = new Node('DiscipleCount');
      const label = bubble.addComponent(Label);
      label.string = `x${count}`;
      label.fontSize = 18;
      label.lineHeight = 20;
      label.color = new Color(255, 255, 255, 255);
      bubble.setPosition(new Vec3(size * 0.24, -size * 0.18, 0));
      this.node.addChild(bubble);
    }
  }

  private drawRock(size: number): void {
    if (!this.graphics) {
      return;
    }
    this.graphics.fillColor = new Color(142, 151, 158, 255);
    this.graphics.roundRect(-size * 0.34, -size * 0.26, size * 0.68, size * 0.52, 18);
    this.graphics.fill();
    this.graphics.fillColor = new Color(188, 197, 203, 180);
    this.graphics.circle(-size * 0.12, size * 0.08, size * 0.08);
    this.graphics.circle(size * 0.14, -size * 0.04, size * 0.06);
    this.graphics.fill();
  }
}

