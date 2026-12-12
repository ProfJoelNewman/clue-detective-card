import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { Card, CardCategory, EditionType, GameConfig, Player } from '../types/clue';
import {
  buildDeckForEdition,
  computeInitials,
  getStandardDealCounts,
  TOKEN_COLORS,
} from '../data/decks';

interface SetupScreenProps {
  initialConfig: GameConfig;
  hasActiveGame: boolean;
  onStartGame: (config: GameConfig) => void;
  onResumeGame?: () => void;
}

const CATEGORY_TITLES: Record<CardCategory, string> = {
  suspect: 'Suspects (6)',
  weapon: 'Weapons (6)',
  room: 'Rooms (9)',
};

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialConfig,
  hasActiveGame,
  onStartGame,
  onResumeGame,
}) => {
  const [edition, setEdition] = useState<EditionType>(initialConfig.edition);
  const [cards, setCards] = useState<Card[]>(() =>
    initialConfig.cards.map((c) => ({ ...c })),
  );
  const [players, setPlayers] = useState<Player[]>(() =>
    initialConfig.players.map((p) => ({ ...p })),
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
      prev.map((p, idx) =>
        p.id === playerId
          ? {
              ...p,
              name,
              initials: p.isMe && name.trim().toLowerCase() === 'me'
                ? 'ME'
                : computeInitials(name, `P${idx + 1}`),
            }
          : p,
      ),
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
      return next;
    });
  };

  const handleAddPlayer = () => {
    if (players.length >= 6) return;
    const usedColors = new Set(players.map((p) => p.color));
    const availableColor =
      TOKEN_COLORS.find((c) => !usedColors.has(c.hex))?.hex ?? '#D4AF37';
    const nextNum = players.length + 1;
    const newId = `p-${Date.now().toString(36)}`;
    setPlayers((prev) => [
      ...prev,
      {
        id: newId,
        name: `Player ${nextNum}`,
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

    // Keep Me's cardCount synced if card counts are enabled and starting hand is selected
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

  const cardsByCategory = useMemo(() => {
    return {
      suspect: cards.filter((c) => c.category === 'suspect'),
      weapon: cards.filter((c) => c.category === 'weapon'),
      room: cards.filter((c) => c.category === 'room'),
    };
  }, [cards]);

  return (
    <div className="min-h-[100dvh] noir-ambient-bg text-[#F3EFE6] flex flex-col">
      <div className="max-w-xl w-full mx-auto px-4 pt-6 pb-32 space-y-6 safe-pt">
        {/* Mansion Noir Masthead */}
        <header className="text-center space-y-2 border-b border-[#D4AF37]/25 pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1A1D24] border border-[#D4AF37]/35 text-[#D4AF37] text-[11px] font-semibold tracking-[0.2em] uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Tudor Mansion Case File
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F7F3E8]">
            Clue Detective Card
          </h1>
          <p className="text-xs sm:text-sm text-[#949BA8] max-w-sm mx-auto">
            Configure your edition, table turn order, and starting hand. Everything saves
            automatically on your phone.
          </p>
          {hasActiveGame && onResumeGame && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onResumeGame}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#1A1D24] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold hover:bg-[#222631] transition"
              >
                ← Return to Active Game Without Resetting
              </button>
            </div>
          )}
        </header>

        {/* Section 1: Edition & Card Deck */}
        <section className="bg-[#1A1D24] border border-[#2B303E] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/30">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-editorial text-lg font-semibold text-[#F3EFE6]">
                1. Card Deck Edition
              </h2>
              <p className="text-xs text-[#949BA8]">
                21-card mansion deck (6 Suspects • 6 Weapons • 9 Rooms)
              </p>
            </div>
            <span className="font-mono-grid text-xs px-2.5 py-1 rounded-md bg-[#111318] border border-[#2B303E] text-[#D4AF37]">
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
                  className={`min-h-[54px] rounded-xl px-2.5 py-2 text-left border transition flex flex-col justify-center ${
                    active
                      ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#F7F3E8] shadow-[0_0_15px_rgba(212,175,55,0.18)]'
                      : 'bg-[#111318]/80 border-[#2B303E] text-[#949BA8] hover:border-[#3E4558]'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-semibold flex items-center justify-between">
                    {opt.title}
                    {active && <Check className="w-3.5 h-3.5 text-[#D4AF37]" />}
                  </span>
                  <span className="text-[11px] opacity-80 truncate">{opt.sub}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomDeckEditor((v) => !v)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#111318]/70 border border-[#2B303E] text-xs text-[#C8C2B4] flex items-center justify-between hover:border-[#D4AF37]/40 transition"
          >
            <span>Customize individual card names</span>
            {showCustomDeckEditor ? (
              <ChevronUp className="w-4 h-4 text-[#D4AF37]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#949BA8]" />
            )}
          </button>

          {showCustomDeckEditor && (
            <div className="space-y-4 pt-1 border-t border-[#2B303E]">
              <div className="flex items-center justify-between text-xs text-[#949BA8]">
                <span>Tap any card below to rename for themed Clue editions:</span>
                <button
                  type="button"
                  onClick={() => handleEditionSwitch('classic')}
                  className="inline-flex items-center gap-1 text-[#D4AF37] hover:underline min-h-[36px] px-2"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Classic
                </button>
              </div>
              {(['suspect', 'weapon', 'room'] as const).map((cat) => (
                <div key={cat} className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {CATEGORY_TITLES[cat]}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {cardsByCategory[cat].map((card) => (
                      <input
                        key={card.id}
                        type="text"
                        value={card.name}
                        onChange={(e) => handleCardRename(card.id, e.target.value)}
                        aria-label={`Rename ${card.name}`}
                        className="min-h-[44px] px-3 rounded-lg bg-[#111318] border border-[#2B303E] text-xs text-[#F3EFE6] focus:outline-none focus:border-[#D4AF37]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 2: Players & Clockwise Turn Order */}
        <section className="bg-[#1A1D24] border border-[#2B303E] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/30">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-editorial text-lg font-semibold text-[#F3EFE6] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#D4AF37]" />
                2. Players &amp; Turn Order
              </h2>
              <p className="text-xs text-[#949BA8]">
                Arrange clockwise around the table (2–6 players). Tap dot for token color.
              </p>
            </div>
            <span className="font-mono-grid text-xs px-2.5 py-1 rounded-md bg-[#111318] border border-[#2B303E] text-[#D4AF37]">
              {players.length} / 6
            </span>
          </div>

          <div className="space-y-2.5">
            {players.map((player, index) => (
              <div
                key={player.id}
                className="rounded-xl bg-[#111318] border border-[#2B303E] p-2.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono-grid text-[11px] text-[#949BA8] w-5 text-center shrink-0">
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
                    aria-label={`Token color for ${player.name}`}
                    className="w-11 h-11 rounded-xl bg-[#1A1D24] border border-[#2B303E] flex items-center justify-center shrink-0 hover:border-[#D4AF37]/60"
                  >
                    <span
                      className="w-5 h-5 rounded-full ring-2 ring-white/20"
                      style={{ backgroundColor: player.color }}
                    />
                  </button>

                  {/* Player Name Input */}
                  <div className="relative flex-1 min-w-0">
                    <input
                      type="text"
                      value={player.name}
                      onChange={(e) => handlePlayerNameChange(player.id, e.target.value)}
                      placeholder={player.isMe ? 'Your Name (Me)' : `Player ${index + 1}`}
                      className="w-full min-h-[44px] pl-3 pr-14 rounded-xl bg-[#1A1D24] border border-[#2B303E] text-sm font-medium text-[#F3EFE6] focus:outline-none focus:border-[#D4AF37]"
                    />
                    {player.isMe && (
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] font-mono-grid text-[10px] font-bold">
                        YOU
                      </span>
                    )}
                  </div>

                  {/* Reorder Up / Down */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMovePlayer(index, -1)}
                      aria-label={`Move ${player.name} earlier in turn order`}
                      className="w-11 h-11 rounded-xl bg-[#1A1D24] border border-[#2B303E] flex items-center justify-center text-[#C8C2B4] disabled:opacity-30 hover:border-[#D4AF37]/40"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === players.length - 1}
                      onClick={() => handleMovePlayer(index, 1)}
                      aria-label={`Move ${player.name} later in turn order`}
                      className="w-11 h-11 rounded-xl bg-[#1A1D24] border border-[#2B303E] flex items-center justify-center text-[#C8C2B4] disabled:opacity-30 hover:border-[#D4AF37]/40"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    {!player.isMe && players.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePlayer(player.id)}
                        aria-label={`Remove ${player.name}`}
                        className="w-11 h-11 rounded-xl bg-[#1A1D24] border border-[#B91C1C]/35 flex items-center justify-center text-[#F87171] hover:bg-[#B91C1C]/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Token Color Swatches */}
                {colorPickerPlayerId === player.id && (
                  <div className="flex items-center flex-wrap gap-2 pt-1.5 pl-7">
                    {TOKEN_COLORS.map((swatch) => (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => handlePlayerColorChange(player.id, swatch.hex)}
                        title={swatch.label}
                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition ${
                          player.color === swatch.hex
                            ? 'border-[#F3EFE6] scale-110'
                            : 'border-transparent opacity-80 hover:opacity-100'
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
                  <div className="flex items-center justify-between pl-7 pt-1 text-xs text-[#949BA8]">
                    <span>Cards dealt to {player.name || 'player'}:</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStepCardCount(player.id, -1)}
                        className="w-9 h-9 rounded-lg bg-[#1A1D24] border border-[#2B303E] font-mono-grid text-sm text-[#F3EFE6]"
                      >
                        -
                      </button>
                      <span className="font-mono-grid text-sm font-semibold w-8 text-center text-[#D4AF37]">
                        {typeof player.cardCount === 'number' ? player.cardCount : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepCardCount(player.id, 1)}
                        className="w-9 h-9 rounded-lg bg-[#1A1D24] border border-[#2B303E] font-mono-grid text-sm text-[#F3EFE6]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {players.length < 6 && (
              <button
                type="button"
                onClick={handleAddPlayer}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#111318] border border-dashed border-[#D4AF37]/50 text-[#D4AF37] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#D4AF37]/10 transition"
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
              className={`min-h-[46px] px-3.5 rounded-xl border text-xs font-medium transition ${
                showCardCounts
                  ? 'bg-[#D4AF37]/15 border-[#D4AF37]/60 text-[#D4AF37]'
                  : 'bg-[#111318] border-[#2B303E] text-[#C8C2B4]'
              }`}
            >
              {showCardCounts ? 'Hide Card Counts' : 'Optional: Card Counts'}
            </button>
          </div>

          {showCardCounts && (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[#111318] border border-[#2B303E]">
              <span className="text-[#949BA8]">
                Total dealt:{' '}
                <strong
                  className={`font-mono-grid ${
                    totalConfiguredCards === 18 ? 'text-[#10B981]' : 'text-[#D4AF37]'
                  }`}
                >
                  {totalConfiguredCards ?? 0} / 18
                </strong>{' '}
                (+ 3 in Envelope = 21)
              </span>
              <button
                type="button"
                onClick={handleAutoDealCounts}
                className="text-[#D4AF37] font-semibold hover:underline min-h-[32px] px-1"
              >
                Auto-fill 18
              </button>
            </div>
          )}
        </section>

        {/* Section 3: My Starting Hand */}
        <section className="bg-[#1A1D24] border border-[#2B303E] rounded-2xl p-4 space-y-4 shadow-lg shadow-black/30">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-editorial text-lg font-semibold text-[#F3EFE6]">
                3. My Starting Hand
              </h2>
              <p className="text-xs text-[#949BA8]">
                Tap the cards dealt to you. They auto-mark ✅ for you and ❌ for everyone
                else.
              </p>
            </div>
            <span className="font-mono-grid text-xs px-2.5 py-1 rounded-md bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] font-semibold">
              {startingHandIds.length} SELECTED
            </span>
          </div>

          {(['suspect', 'weapon', 'room'] as const).map((cat) => (
            <div key={cat} className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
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
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition ${
                        selected
                          ? 'bg-[#10B981]/18 border-[#10B981] text-[#ECFDF5] shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-[#111318] border-[#2B303E] text-[#C8C2B4] hover:border-[#3D4457]'
                      }`}
                    >
                      <span className="truncate">{card.name}</span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#10B981] text-[#111318] flex items-center justify-center shrink-0">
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
          <label className="flex items-start gap-3 p-3 rounded-xl bg-[#111318] border border-[#2B303E] cursor-pointer">
            <input
              type="checkbox"
              checked={completeStartingHand}
              onChange={(e) => setCompleteStartingHand(e.target.checked)}
              className="mt-0.5 w-5 h-5 accent-[#D4AF37] rounded shrink-0"
            />
            <div className="text-xs space-y-0.5">
              <div className="font-semibold text-[#F3EFE6]">
                Mark remaining unselected cards as ❌ for Me
              </div>
              <div className="text-[#949BA8]">
                Recommended when you select your complete starting hand above so cards you
                don&apos;t hold are immediately ruled out for your column.
              </div>
            </div>
          </label>
        </section>
      </div>

      {/* Fixed Thumb-Zone Start CTA */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[#111318]/95 backdrop-blur-md border-t border-[#D4AF37]/25 px-4 pt-3 safe-pb">
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            onClick={handleStart}
            className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-[#C89E2B] via-[#D4AF37] to-[#E5C453] text-[#111318] font-bold text-base shadow-[0_6px_24px_rgba(212,175,55,0.32)] flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <ShieldCheck className="w-5 h-5" />
            {hasActiveGame ? 'Start New Case With These Settings' : 'Open Detective Card'}
          </button>
        </div>
      </div>
    </div>
  );
};
