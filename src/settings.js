/* The one file to change to turn ads up or down. Each site has its own level:
   "off"     no ads
   "light"   at most one every 10 minutes
   "normal"  at most one every 5 minutes
   "heavy"   at most one every 3 minutes
   "off" also hides "watch an ad" offers. Kid mode and under 16s are always protected, whatever is written here.
   crazygames: leave "off" during their trial, which allows no ads. Change to "light" when they accept the game. */
window.SQ_SETTINGS={ads:{web:"off",itch:"off",wavedash:"off",crazygames:"off",app:"off",other:"off"}};
