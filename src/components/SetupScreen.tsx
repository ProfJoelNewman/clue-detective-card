import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Card, CardCategory, EditionType, GameConfig, Player } from '../types/clue';
import {
  buildDeckForEdition,
  computeInitials,
  getStandardDealCounts,
  TOKEN_COLORS,
} from '../data/decks';

export const APP_BUILD_VERSION = 'v1.4';

interface SetupScreenProps {
  initialConfig: GameConfig;
  hasActiveGame: boolean;
  canNativeInstall: boolean;
  isInstalled: boolean;
  onOpenShareInstall: () => void;
  onStartGame: (config: GameConfig) => void;
  onResumeGame?: () => void;
}

const CATEGORY_TITLES: Record<CardCategory, string> = {
  suspect: 'Suspects (6)',
  weapon: 'Weapons (6)',
  room: 'Rooms (9)',
};

function isDefaultPlaceholderName(name: string, isMe: boolean): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  if (isMe && trimmed.toLowerCase() === 'me') return true;
  if (!isMe && /^player\s+\d+$/i.test(trimmed)) return true;
  return false;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialConfig,
  hasActiveGame,
  canNativeInstall,
  isInstalled,
  onOpenShareInstall,
  onStartGame,
  onResumeGame,
}) => {
  const [edition, setEdition] = useState<EditionType>(initialConfig.edition);
  const [cards, setCards] = useState<Card[]>(() =>
    initialConfig.cards.map((c) => ({ ...c })),
  );

  // Convert generic default names ("Me", "Player 2", etc.) to empty editable strings in Setup
  // so tapping a field on mobile lets you type immediately without backspacing placeholder text!
  const [players, setPlayers] = useState<Player[]>(() =>
    initialConfig.players.map((p, idx) => {
      const isPlaceholder = isDefaultPlaceholderName(p.name, p.isMe);
      const effectiveLabel = p.isMe ? 'Me' : `Player ${idx + 1}`;
      return {
        ...p,
        name: isPlaceholder ? '' : p.name,
        initials: isPlaceholder
          ? p.isMe
            ? 'ME'
            : `P${idx + 1}`
          : computeInitials(p.name, effectiveLabel),
      };
    }),
  );

  const [startingHandIds, setStartingHandIds] = useState<string[]>(() => [
    ...initialConfig.startingHandIds,
  ]);
  const [completeStartingHand, setCompleteStartingHand] = useState<boolean>(
    initialConfig.completeStartingHand,
  );
  const [showCustomDeckEditor, setShowCustomDeckEditor] = useState<boolean>(
    initialConfig.edition === 'custom',
  );
  const [showCardCounts, setShowCardCounts] = useState<boolean>(() =>
    initialConfig.players.some((p) => typeof p.cardCount === 'number'),
  );
  const [colorPickerPlayerId, setColorPickerPlayerId] = useState<string | null>(null);
  const [focusedPlayerId, setFocusedPlayerId] = useState<string | null>(null);
  const [isAnyInputFocused, setIsAnyInputFocused] = useState<boolean>(false);

  // Detect mobile virtual keyboard opening via visualViewport as an extra safeguard
  const [isKeyboardOpen, setIsKeyboardOpen] = useState<boolean>(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const baselineHeight = window.innerHeight;
    const onResize = () => {
      const vv = window.visualViewport;
      if (!vv) return;
      setIsKeyboardOpen(baselineHeight - vv.height > 140);
    };
    window.visualViewport.addEventListener('resize', onResize);
    return () => window.visualViewport?.removeEventListener('resize', onResize);
  }, []);

  const hideFixedBottomBar = isAnyInputFocused || isKeyboardOpen;

  const handleEditionSwitch = (nextEdition: EditionType) => {
    setEdition(nextEdition);
    if (nextEdition === 'classic' || nextEdition === 'modern') {
      setCards(buildDeckForEdition(nextEdition));
      setShowCustomDeckEditor(false);
    } else {
      setShowCustomDeckEditor(true);
    }
  };

  const handleCardRename = (cardId: string, newName: string) => {
    setEdition('custom');
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, name: newName } : c)),
    );
  };

  const handlePlayerNameChange = (playerId: string, name: string) => {
    setPlayers((prev) =>
      prev.map((p, idx) => {
        if (p.id !== playerId) return p;
        const trimmed = name.trim();
        const fallbackInitials = p.isMe ? 'ME' : `P${idx + 1}`;
        return {
          ...p,
          name,
          initials: trimmed
            ? p.isMe && trimmed.toLowerCase() === 'me'
              ? 'ME'
              : computeInitials(trimmed, fallbackInitials)
            : fallbackInitials,
        };
      }),
    );
  };

  const handlePlayerColorChange = (playerId: string, hex: string) => {
    setPlayers((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, color: hex } : p)),
    );
    setColorPickerPlayerId(null);
  };

  const handleMovePlayer = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= players.length) return;
    setPlayers((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((p, idx) => ({
        ...p,
        initials: p.name.trim()
          ? computeInitials(p.name, p.isMe ? 'ME' : `P${idx + 1}`)
          : p.isMe
            ? 'ME'
            : `P${idx + 1}`,
      }));
    });
  };

  const handleAddPlayer = () => {
    if (players.length >= 6) return;
    const usedColors = new Set(players.map((p) => p.color));
    const availableColor =
      TOKEN_COLORS.find((c) => !usedColors.has(c.hex))?.hex ?? '#EAC14D';
    const nextNum = players.length + 1;
    const newId = `p-${Date.now().toString(36)}`;
    setPlayers((prev) => [
      ...prev,
      {
        id: newId,
        name: '',
        initials: `P${nextNum}`,
        isMe: false,
        color: availableColor,
      },
    ]);
  };

  const handleRemovePlayer = (playerId: string) => {
    if (players.length <= 2) return;
    setPlayers((prev) => prev.filter((p) => p.id !== playerId));
  };

  const handleAutoDealCounts = () => {
    const counts = getStandardDealCounts(players.length);
    setShowCardCounts(true);
    setPlayers((prev) =>
      prev.map((p, idx) => ({
        ...p,
        cardCount: counts[idx],
      })),
    );
  };

  const handleClearDealCounts = () => {
    setPlayers((prev) =>
      prev.map((p) => {
        const copy = { ...p };
        delete copy.cardCount;
        return copy;
      }),
    );
  };

  const handleStepCardCount = (playerId: string, delta: number) => {
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id !== playerId) return p;
        const current = typeof p.cardCount === 'number' ? p.cardCount : 3;
        const next = Math.max(0, Math.min(18, current + delta));
        return { ...p, cardCount: next };
      }),
    );
  };

  const toggleStartingCard = (cardId: string) => {
    setStartingHandIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId],
    );
  };

  const totalConfiguredCards = useMemo(() => {
    const withCounts = players.filter((p) => typeof p.cardCount === 'number');
    if (withCounts.length === 0) return null;
    return withCounts.reduce((acc, p) => acc + (p.cardCount ?? 0), 0);
  }, [players]);

  const handleStart = () => {
    const sanitizedPlayers = players.map((p, idx) => {
      const cleanName = p.name.trim() || (p.isMe ? 'Me' : `Player ${idx + 1}`);
      return {
        ...p,
        name: cleanName,
        initials:
          p.isMe && cleanName.toLowerCase() === 'me'
            ? 'ME'
            : computeInitials(cleanName, `P${idx + 1}`),
      };
    });

    const sanitizedCards = cards.map((c, idx) => ({
      ...c,
      name: c.name.trim() || `Card ${idx + 1}`,
    }));

    const meIdx = sanitizedPlayers.findIndex((p) => p.isMe);
    if (
      meIdx >= 0 &&
      typeof sanitizedPlayers[meIdx].cardCount === 'number' &&
      startingHandIds.length > 0 &&
      completeStartingHand
    ) {
      sanitizedPlayers[meIdx] = {
        ...sanitizedPlayers[meIdx],
        cardCount: startingHandIds.length,
      };
    }

    onStartGame({
      edition,
      cards: sanitizedCards,
      players: sanitizedPlayers,
      startingHandIds,
      completeStartingHand,
    });
  };

  const handleInputFocusScroll = (
    el: HTMLInputElement,
    playerId?: string,
  ) => {
    setIsAnyInputFocused(true);
    if (playerId) setFocusedPlayerId(playerId);
    // Center the active input smoothly above the mobile virtual keyboard
    window.setTimeout(() => {
      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 160);
  };

  const handleInputBlur = () => {
    window.setTimeout(() => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
        setIsAnyInputFocused(false);
        setFocusedPlayerId(null);
      }
    }, 100);
  };

  const cardsByCategory = useMemo(() => {
    return {
      suspect: cards.filter((c) => c.category === 'suspect'),
      weapon: cards.filter((c) => c.category === 'weapon'),
      room: cards.filter((c) => c.category === 'room'),
    };
  }, [cards]);

  return (
    <div className="min-h-[100dvh] noir-ambient-bg text-[#FCFBF7] flex flex-col">
      <div
        className={`max-w-xl w-full mx-auto px-4 pt-5 space-y-5 safe-pt ${
          hideFixedBottomBar ? 'pb-12' : 'pb-32'
        }`}
      >
        {/* Mansion Masthead + Share QR / Install App Bar */}
        <header className="text-center space-y-2.5 border-b border-[#EAC14D]/35 pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2C3447] border border-[#EAC14D]/50 text-[#F5D36C] text-[11px] font-bold tracking-[0.16em] uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tudor Mansion Case File • {APP_BUILD_VERSION}</span>
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#FCFBF7]">
            Clue Detective Card
          </h1>
          <p className="text-xs sm:text-sm text-[#DCE2EE] max-w-sm mx-auto leading-relaxed">
            Configure your edition, table turn order, and starting hand. Auto-saves on
            your phone and works offline.
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onOpenShareInstall}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#2C3447] border border-[#EAC14D]/65 text-[#FCFBF7] text-xs font-bold hover:bg-[#343E54] shadow-sm transition"
            >
              {canNativeInstall && !isInstalled ? (
                <>
                  <Download className="w-4 h-4 text-[#EAC14D]" />
                  Install App &amp; Share QR Code
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4 text-[#EAC14D]" />
                  Share QR Code / Install App
                </>
              )}
            </button>

            {hasActiveGame && onResumeGame && (
              <button
                type="button"
                onClick={onResumeGame}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#222836] border border-[#4A5775] text-[#F5D36C] text-xs font-bold hover:bg-[#2E374B] transition"
              >
                ← Return to Active Game
              </button>
            )}
          </div>
        </header>

        {/* Section 1: Edition & Card Deck */}
        <section className="bg-[#2C3447] border border-[#44506B] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-editorial text-lg font-bold text-[#FCFBF7]">
                1. Card Deck Edition
              </h2>
              <p className="text-xs text-[#CBD3E3]">
                21-card mansion deck (6 Suspects • 6 Weapons • 9 Rooms)
              </p>
            </div>
            <span className="font-mono-grid text-xs font-bold px-2.5 py-1 rounded-md bg-[#222836] border border-[#44506B] text-[#F5D36C] whitespace-nowrap shrink-0">
              21 CARDS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'classic', title: 'Classic', sub: 'Mrs. White' },
                { id: 'modern', title: 'Modern', sub: 'Dr. Orchid' },
                { id: 'custom', title: 'Custom', sub: 'Edit Names' },
              ] as const
            ).map((opt) => {
              const active = edition === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleEditionSwitch(opt.id)}
                  className={`min-h-[56px] rounded-xl px-2.5 py-2 text-left border transition flex flex-col justify-center ${
                    active
                      ? 'bg-[#EAC14D]/22 border-[#EAC14D] text-[#FCFBF7] shadow-[0_0_15px_rgba(234,193,77,0.2)]'
                      : 'bg-[#222836] border-[#44506B] text-[#CBD3E3] hover:border-[#5D6D8F]'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-bold flex items-center justify-between">
                    {opt.title}
                    {active && <Check className="w-3.5 h-3.5 text-[#EAC14D]" />}
                  </span>
                  <span className="text-[11px] text-[#DCE2EE] truncate">{opt.sub}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomDeckEditor((v) => !v)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#222836] border border-[#44506B] text-xs font-medium text-[#E6ECF5] flex items-center justify-between hover:border-[#EAC14D]/55 transition"
          >
            <span>Customize individual card names</span>
            {showCustomDeckEditor ? (
              <ChevronUp className="w-4 h-4 text-[#EAC14D]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#CBD3E3]" />
            )}
          </button>

          {showCustomDeckEditor && (
            <div className="space-y-4 pt-2 border-t border-[#44506B]">
              <div className="flex items-center justify-between text-xs text-[#CBD3E3]">
                <span>Tap any card below to rename for themed Clue editions:</span>
                <button
                  type="button"
                  onClick={() => handleEditionSwitch('classic')}
                  className="inline-flex items-center gap-1 text-[#F5D36C] font-semibold hover:underline min-h-[36px] px-2"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Classic
                </button>
              </div>
              {(['suspect', 'weapon', 'room'] as const).map((cat) => (
                <div key={cat} className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5D36C]">
                    {CATEGORY_TITLES[cat]}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {cardsByCategory[cat].map((card) => (
                      <input
                        key={card.id}
                        type="text"
                        value={card.name}
                        onFocus={(e) => handleInputFocusScroll(e.currentTarget)}
                        onBlur={handleInputBlur}
                        onChange={(e) => handleCardRename(card.id, e.target.value)}
                        aria-label={`Rename card ${card.id}`}
                        className="w-full min-h-[48px] px-3.5 scroll-my-24 rounded-xl bg-[#141924] border-2 border-[#55668A] text-base font-semibold text-white focus:outline-none focus:border-[#EAC14D] focus:ring-2 focus:ring-[#EAC14D]/30"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 2: Players & Clockwise Turn Order */}
        <section className="bg-[#2C3447] border border-[#44506B] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-editorial text-lg font-bold text-[#FCFBF7] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#EAC14D]" />
                2. Players &amp; Turn Order
              </h2>
              <p className="text-xs text-[#CBD3E3]">
                Tap any box below to type player names. Arrange clockwise around the table.
              </p>
            </div>
            <span className="font-mono-grid text-xs font-bold px-2.5 py-1 rounded-md bg-[#222836] border border-[#44506B] text-[#F5D36C] whitespace-nowrap shrink-0">
              {players.length} / 6
            </span>
          </div>

          <div className="space-y-3">
            {players.map((player, index) => {
              const isFocused = focusedPlayerId === player.id;
              const fallbackDisplayName = player.isMe ? 'Me' : `Player ${index + 1}`;
              const displayLabel = player.name.trim() || fallbackDisplayName;

              return (
                <div
                  key={player.id}
                  className={`rounded-xl border p-3 space-y-2.5 transition ${
                    isFocused
                      ? 'bg-[#283146] border-[#EAC14D] ring-2 ring-[#EAC14D]/30'
                      : 'bg-[#222836] border-[#4A5775]'
                  }`}
                >
                  {/* Row 1: Turn Badge, Token Color, Live Name/Initials Preview, and Reorder/Delete */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-grid text-xs font-bold px-2 py-1 rounded-lg bg-[#2C3447] border border-[#4A5775] text-[#F5D36C] shrink-0">
                        #{index + 1}
                      </span>

                      {/* Token Color Picker Trigger */}
                      <button
                        type="button"
                        onClick={() =>
                          setColorPickerPlayerId((cur) =>
                            cur === player.id ? null : player.id,
                          )
                        }
                        aria-label={`Token color for player ${index + 1}`}
                        className="w-10 h-10 rounded-xl bg-[#2C3447] border border-[#4A5775] flex items-center justify-center shrink-0 hover:border-[#EAC14D]"
                      >
                        <span
                          className="w-5 h-5 rounded-full ring-2 ring-white/35 shrink-0"
                          style={{ backgroundColor: player.color }}
                        />
                      </button>

                      {player.isMe ? (
                        <span className="px-2 py-1 rounded-md bg-[#EAC14D]/25 border border-[#EAC14D]/75 text-[#FDE68A] font-mono-grid text-[11px] font-extrabold whitespace-nowrap shrink-0">
                          YOU • {player.initials}
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-md bg-[#2C3447] border border-[#4A5775] font-mono-grid text-[11px] font-bold text-[#F5D36C] whitespace-nowrap shrink-0">
                          {player.initials}
                        </span>
                      )}
                    </div>

                    {/* Reorder Up / Down & Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMovePlayer(index, -1)}
                        aria-label={`Move player ${index + 1} earlier in turn order`}
                        className="w-10 h-10 rounded-xl bg-[#2C3447] border border-[#4A5775] flex items-center justify-center text-[#E6ECF5] disabled:opacity-35 hover:border-[#EAC14D]/60"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === players.length - 1}
                        onClick={() => handleMovePlayer(index, 1)}
                        aria-label={`Move player ${index + 1} later in turn order`}
                        className="w-10 h-10 rounded-xl bg-[#2C3447] border border-[#4A5775] flex items-center justify-center text-[#E6ECF5] disabled:opacity-35 hover:border-[#EAC14D]/60"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      {!player.isMe && players.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(player.id)}
                          aria-label={`Remove player ${index + 1}`}
                          className="w-10 h-10 rounded-xl bg-[#2C3447] border border-[#F87171]/50 flex items-center justify-center text-[#FCA5A5] hover:bg-[#DC2626]/25"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Full-Width High-Contrast Player Name Input (centered above mobile keyboard!) */}
                  <div className="relative w-full">
                    <input
                      type="text"
                      inputMode="text"
                      enterKeyHint="done"
                      autoComplete="off"
                      autoCapitalize="words"
                      value={player.name}
                      onFocus={(e) => handleInputFocusScroll(e.currentTarget, player.id)}
                      onBlur={handleInputBlur}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      onChange={(e) => handlePlayerNameChange(player.id, e.target.value)}
                      placeholder={
                        player.isMe
                          ? 'Your name (default: Me)'
                          : `Player ${index + 1} name`
                      }
                      aria-label={`Player ${index + 1} name`}
                      style={{
                        color: '#FFFFFF',
                        WebkitTextFillColor: '#FFFFFF',
                        backgroundColor: '#121722',
                      }}
                      className="w-full min-h-[52px] pl-4 pr-11 scroll-my-28 rounded-xl bg-[#121722] border-2 border-[#5B6D94] text-lg font-bold text-white placeholder:text-[#8E9BB5] placeholder:font-normal focus:outline-none focus:border-[#EAC14D]"
                    />
                    {player.name.length > 0 && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handlePlayerNameChange(player.id, '')}
                        aria-label={`Clear player ${index + 1} name`}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#CBD3E3] hover:text-white hover:bg-[#2C3447]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Inline Token Color Swatches */}
                  {colorPickerPlayerId === player.id && (
                    <div className="flex items-center flex-wrap gap-2 pt-1 pl-1">
                      {TOKEN_COLORS.map((swatch) => (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => handlePlayerColorChange(player.id, swatch.hex)}
                          title={swatch.label}
                          className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition ${
                            player.color === swatch.hex
                              ? 'border-white scale-110'
                              : 'border-transparent opacity-85 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {player.color === swatch.hex && (
                            <Check className="w-4 h-4 text-[#111318] stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Optional Dealt Card Count Row */}
                  {showCardCounts && (
                    <div className="flex items-center justify-between pl-1 pt-1 text-xs text-[#DCE2EE]">
                      <span>Cards dealt to {displayLabel}:</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepCardCount(player.id, -1)}
                          className="w-9 h-9 rounded-lg bg-[#2C3447] border border-[#4A5775] font-mono-grid text-sm font-bold text-[#FCFBF7]"
                        >
                          -
                        </button>
                        <span className="font-mono-grid text-sm font-bold w-8 text-center text-[#F5D36C]">
                          {typeof player.cardCount === 'number' ? player.cardCount : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepCardCount(player.id, 1)}
                          className="w-9 h-9 rounded-lg bg-[#2C3447] border border-[#4A5775] font-mono-grid text-sm font-bold text-[#FCFBF7]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {players.length < 6 && (
              <button
                type="button"
                onClick={handleAddPlayer}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#222836] border border-dashed border-[#EAC14D]/70 text-[#F5D36C] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-[#EAC14D]/15 transition"
              >
                <Plus className="w-4 h-4" /> Add Player
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (!showCardCounts) {
                  handleAutoDealCounts();
                } else {
                  handleClearDealCounts();
                  setShowCardCounts(false);
                }
              }}
              className={`min-h-[46px] px-3.5 rounded-xl border text-xs font-semibold transition ${
                showCardCounts
                  ? 'bg-[#EAC14D]/20 border-[#EAC14D] text-[#FDE68A]'
                  : 'bg-[#222836] border-[#44506B] text-[#E6ECF5]'
              }`}
            >
              {showCardCounts ? 'Hide Card Counts' : 'Optional: Card Counts'}
            </button>
          </div>

          {showCardCounts && (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[#222836] border border-[#44506B]">
              <span className="text-[#DCE2EE]">
                Total dealt:{' '}
                <strong
                  className={`font-mono-grid ${
                    totalConfiguredCards === 18 ? 'text-[#6EE7B7]' : 'text-[#F5D36C]'
                  }`}
                >
                  {totalConfiguredCards ?? 0} / 18
                </strong>{' '}
                (+ 3 in Envelope = 21)
              </span>
              <button
                type="button"
                onClick={handleAutoDealCounts}
                className="text-[#F5D36C] font-bold hover:underline min-h-[32px] px-1"
              >
                Auto-fill 18
              </button>
            </div>
          )}
        </section>

        {/* Section 3: My Starting Hand */}
        <section className="bg-[#2C3447] border border-[#44506B] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-editorial text-lg font-bold text-[#FCFBF7]">
                3. My Starting Hand
              </h2>
              <p className="text-xs text-[#CBD3E3]">
                Tap the cards dealt to you. They auto-mark ✅ for you and ❌ for everyone
                else.
              </p>
            </div>
            <span className="font-mono-grid text-xs px-2.5 py-1 rounded-md bg-[#10B981]/25 border border-[#34D399]/70 text-[#A7F3D0] font-bold">
              {startingHandIds.length} SELECTED
            </span>
          </div>

          {(['suspect', 'weapon', 'room'] as const).map((cat) => (
            <div key={cat} className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#F5D36C]">
                {CATEGORY_TITLES[cat]}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {cardsByCategory[cat].map((card) => {
                  const selected = startingHandIds.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => toggleStartingCard(card.id)}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition ${
                        selected
                          ? 'bg-[#10B981]/28 border-[#34D399] text-[#FCFBF7] shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                          : 'bg-[#222836] border-[#44506B] text-[#E6ECF5] hover:border-[#5D6D8F]'
                      }`}
                    >
                      <span className="truncate">{card.name}</span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#34D399] text-[#111827] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Auto-cross unselected cards for Me */}
          <label className="flex items-start gap-3 p-3 rounded-xl bg-[#222836] border border-[#44506B] cursor-pointer">
            <input
              type="checkbox"
              checked={completeStartingHand}
              onChange={(e) => setCompleteStartingHand(e.target.checked)}
              className="mt-0.5 w-5 h-5 accent-[#EAC14D] rounded shrink-0"
            />
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-[#FCFBF7]">
                Mark remaining unselected cards as ❌ for Me
              </div>
              <div className="text-[#CBD3E3]">
                Recommended when you select your complete starting hand above so cards you
                don&apos;t hold are immediately ruled out for your column.
              </div>
            </div>
          </label>
        </section>
      </div>

      {/* Start CTA: Automatically un-pins while typing so the mobile keyboard NEVER hides the input! */}
      <div
        className={
          hideFixedBottomBar
            ? 'w-full bg-[#222836] border-t border-[#EAC14D]/40 px-4 py-4'
            : 'fixed bottom-0 inset-x-0 z-40 bg-[#222836]/95 backdrop-blur-md border-t border-[#EAC14D]/40 px-4 pt-3 safe-pb'
        }
      >
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            onClick={handleStart}
            className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-[#D4A734] via-[#EAC14D] to-[#F5D36C] text-[#171C26] font-extrabold text-base shadow-[0_6px_24px_rgba(234,193,77,0.34)] flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <ShieldCheck className="w-5 h-5" />
            {hasActiveGame ? 'Start New Case With These Settings' : 'Open Detective Card'}
          </button>
        </div>
      </div>
    </div>
  );
};
