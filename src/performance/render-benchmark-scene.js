import Phaser from '../lib/phaser.js';
import { Player } from '../objects/player.js';
import { EventBusComponent,CUSTOM_EVENTS } from '../components/events/event-bus-component.js';
import { seededRandom } from './metrics.js';
export const STRESS={normal:24,medium:120,high:360};
export class RenderBenchmarkScene extends Phaser.Scene {
  constructor(){super({key:'RenderBenchmarkScene'});}
  create(){
    this.frame=0;this.replay=false;this.seed=0x4e4f5641;this.stress='normal';
    this.backgrounds=['bg1','bg2','bg3'].map(key=>this.add.sprite(0,0,key,0).setOrigin(0,1).setAlpha(.7).setAngle(90).setScale(1/3));
    const events=new EventBusComponent();this.player=new Player(this,events);events.emit(CUSTOM_EVENTS.PLAYER_SPAWN);this.player.body.reset(225,580);
    this.add.text(12,12,'RENDERING BENCHMARK',{fontSize:'16px',color:'#67e8f9'}).setDepth(1000);
    this.add.text(12,36,'FIXED SEED / NO GAMEPLAY DIFFICULTY CHANGE',{fontSize:'9px',color:'#bed4e7'}).setDepth(1000);
    const random=seededRandom(this.seed);
    this.workload=Array.from({length:STRESS.high},(_,i)=>{const key=i%3===0?'bullet':i%2?'scout':'fighter';const o=this.add.sprite(20+random()*410,85+random()*435,key,0).setData('labType',key==='bullet'?'projectile':'enemy').setData('labVy',110);return {o,x:o.x,y:o.y,phase:random()*Math.PI*2};});
    this.setStress('normal');this.events.once('shutdown',()=>events.removeAllListeners());
  }
  setStress(stress){this.stress=stress in STRESS?stress:'normal';this.workload.forEach((item,i)=>item.o.setVisible(i<STRESS[this.stress]).setActive(i<STRESS[this.stress]));}
  resetReplay(){this.frame=0;this.input.keyboard.resetKeys();this.player.body.reset(225,580);this.player.weaponGameObjectGroup.getChildren().forEach(b=>b.disableBody(true,true));this.applyFrame(0);}
  applyFrame(frame){const t=frame/60;this.backgrounds.forEach(o=>o.setFrame(Math.floor(frame*8/60)%9));for(const item of this.workload)if(item.o.active)item.o.setPosition(item.x+Math.sin(t*.8+item.phase)*12,item.y+Math.sin(t*.6+item.phase)*8);}
  update(){if(!this.player?.body)return;this.applyFrame(this.frame++);if(this.replay){this.player.body.reset(225,580);this.input.keyboard.resetKeys();}}
}
