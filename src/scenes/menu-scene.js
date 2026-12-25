import Phaser from '../lib/phaser.js';
import { MenuNavigation } from '../navigation/menu-navigation.js';
export class MenuScene extends Phaser.Scene {
  constructor(){super({key:'MenuScene'});}
  create(){this.cameras.main.setBackgroundColor('#030b1c');this.navigation=new MenuNavigation(this);const paused=()=>this.navigation.hide(),resumed=()=>this.navigation.show();this.events.on('pause',paused);this.events.on('resume',resumed);this.events.once('shutdown',()=>{this.navigation.destroy();this.events.off('pause',paused);this.events.off('resume',resumed);});}
  showMenu(){this.navigation.section='home';this.navigation.render();}
  showLab(){this.navigation.section='labs';this.navigation.render();}
  showControls(){this.navigation.section='controls';this.navigation.render();}
}
