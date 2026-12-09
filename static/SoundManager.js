class Sound{
  static sound ={
    click1: new Audio('assets/sounds/click.mp3'),
    click2: new Audio('assets/sounds/click2.mp3'),
    bell: new Audio('assets/sounds/bell.mp3'),
    cash: new Audio('assets/sounds/cash.mp3')
  }
  static play(name) {
      const sound = this.sounds[name];

      if (sound) {
          sound.currentTime = 0;
          sound.play();
      }
  }
  static click1() {
      this.play('click1')
  }
  static click2() {
      this.play('click2')
  }
  static bell() {
      this.play('bell')
  }
  static click1() {
      this.play('cash')
  }
}
