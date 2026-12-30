import React from 'react';
import { useGame } from '../lib/store';
import { useLocation } from '../lib/router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useToast } from '../hooks/use-toast';
import pixlabImage from '../assets/pixlab-title.webp';
import { AboutPage } from '../components/AboutPage';
import { offerOwnTab } from '../lib/itch';
import { markPlayEntry } from '../lib/playEntry';
import { audioManager, startThemeMusic } from '../lib/audio';
import { useMusicPreload } from '../hooks/use-music-preload';
import { useRandomPulse } from '../hooks/use-random-pulse';
import { MusicPreloadBar } from '../components/MusicPreloadBar';

const PRIMARY_BUTTON =
  'w-full h-14 text-xl font-pixel bg-primary text-black hover:bg-primary/80 pixel-corners shadow-[0_0_20px_rgba(0,255,245,0.4)] transition-all hover:scale-105';

export default function Home() {
  const { state, dispatch, resetGame, loadFromCode } = useGame();
  const [, setLocation] = useLocation();
  const [codeInput, setCodeInput] = React.useState('');
  const [showAbout, setShowAbout] = React.useState(false);
  const { toast } = useToast();
  // A run worth going back to: alive, and past the untouched first sector
  const canContinue =
    state.stats.hp > 0 && (state.currentLevel > 1 || state.inventory.length > 0 || state.stats.coins > 0);
  const { state: preload, ready: menuReady } = useMusicPreload();
  // Title screen ambience is the artwork glimmer only; the broadcast glitch runs on the lobby.
  const { active: glimmering } = useRandomPulse('glimmer', {
    minDelayMs: 5000,
    maxDelayMs: 11000,
    durationMs: 1200,
    initialDelayMs: 1800,
  });

  // The title theme starts here, before the lobby settings effects run, so the
  // persisted volume has to be pushed into the audio manager up front.
  React.useEffect(() => {
    audioManager.setMusicVolume(state.settings.musicVolume);
    audioManager.setSfxVolume(state.settings.sfxVolume);
  }, [state.settings.musicVolume, state.settings.sfxVolume]);

  React.useEffect(() => {
    if (audioManager.initialized) {
      startThemeMusic();
    }
  }, []);

  const enterLobby = () => {
    dispatch({ type: 'SET_SCREEN', payload: 'lobby' });
    // Mark that we're intentionally navigating to /play (not a page refresh)
    markPlayEntry();
    setLocation('/play');
  };

  const handleContinue = () => {
    startThemeMusic();
    enterLobby();
  };

  const handleStart = () => {
    startThemeMusic();
    // If no code is inputted, start a new game from Sector 1
    if (codeInput.length === 0) {
      resetGame();
      // Clear mods and boss drops for a fresh start
      dispatch({ type: 'SET_MODS', payload: [] });
      dispatch({ type: 'CLEAR_BOSS_DROPS' });
    }
    enterLobby();
  };

  const handleLoad = () => {
    startThemeMusic();
    if (codeInput.length > 0) {
      const success = loadFromCode(codeInput);
      if (success) {
        toast({ 
          title: "GAME LOADED", 
          description: "State restored from code", 
          className: "bg-green-900 border-green-500 text-green-100" 
        });
        enterLobby();
      } else {
        toast({ 
          title: "INVALID CODE", 
          description: "Could not decode game state", 
          className: "bg-red-900 border-red-500 text-red-100" 
        });
      }
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-purple-950 via-black to-cyan-950"
      data-testid="title-screen"
      data-glimmer={glimmering ? 'true' : 'false'}
    >
      {/* Animated background grid */}
      <div 
        className="absolute inset-0 z-0 opacity-20" 
        style={{ 
            backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(0, 255, 245, 0.05) 25%, rgba(0, 255, 245, 0.05) 26%, transparent 27%, transparent 74%, rgba(0, 255, 245, 0.05) 75%, rgba(0, 255, 245, 0.05) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(0, 255, 245, 0.05) 25%, rgba(0, 255, 245, 0.05) 26%, transparent 27%, transparent 74%, rgba(0, 255, 245, 0.05) 75%, rgba(0, 255, 245, 0.05) 76%, transparent 77%, transparent)',
            backgroundSize: '50px 50px',
        }}
      />
      <div className="absolute inset-0 bg-black/40 z-0" />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-md w-full p-6 animate-in fade-in zoom-in duration-1000">
        <div className="home-title-container text-center space-y-4 relative">
            <div className="home-title-bg absolute -z-10" 
              style={{
                width: '100%',
                height: '100%',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className="home-title-art" style={{ backgroundImage: `url(${pixlabImage})` }} />
              <div
                className="home-title-glint"
                data-testid="title-glint"
                style={{ ['--glint-mask' as string]: `url(${pixlabImage})` }}
              />
            </div>
            <h1 className="text-4xl md:text-6xl font-pixel text-primary drop-shadow-[0_0_10px_rgba(0,255,245,0.8)] leading-tight">
                PIXEL<br/><span className="text-secondary" style={{ textShadow: '2px 2px 4px rgba(0, 0, 0, 1), 0 0 8px rgba(0, 0, 0, 0.8)' }}>LABYRINTH</span>
            </h1>
            <p className="text-muted-foreground font-mono text-lg tracking-widest">ROGUE PROTOCOL // V.1.0</p>
        </div>

        {menuReady ? (
          <div className="w-full space-y-4 mt-8" data-testid="title-menu">
            {canContinue && (
              <Button
                data-testid="continue-button"
                className={PRIMARY_BUTTON}
                onClick={handleContinue}
              >
                CONTINUE
              </Button>
            )}
            <Button 
                data-testid="start-run-button"
                variant={canContinue ? 'outline' : 'default'}
                className={canContinue ? 'w-full h-12 font-pixel text-sm border-white/20 hover:bg-white/10' : PRIMARY_BUTTON}
                onClick={handleStart}
            >
                {canContinue ? 'NEW RUN' : 'START RUN'}
            </Button>
            
            <div className="flex gap-2">
                <Input 
                    placeholder="ENTER CODE" 
                    className="font-mono bg-black/50 border-white/20 text-white placeholder:text-white/30"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                />
                <Button variant="outline" className="font-pixel text-xs border-white/20 hover:bg-white/10" onClick={handleLoad}>
                    LOAD
                </Button>
            </div>
            {offerOwnTab() && (
              <p className="text-center font-mono text-base text-muted-foreground" data-testid="own-tab">
                Safari may forget your progress inside this page.{' '}
                <a href={window.location.href} target="_blank" rel="noopener" className="text-primary underline">
                  Play in its own tab
                </a>
              </p>
            )}
            <button
              type="button"
              data-testid="about-button"
              className="mx-auto block min-h-11 px-4 font-mono text-lg text-muted-foreground hover:text-primary"
              onClick={() => setShowAbout(true)}
            >
              ABOUT
            </button>
          </div>
        ) : (
          <MusicPreloadBar state={preload} />
        )}
      </div>
      <AboutPage open={showAbout} onOpenChange={setShowAbout} />
    </div>
  );
}
