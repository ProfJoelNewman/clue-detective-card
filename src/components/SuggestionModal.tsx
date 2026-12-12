import React, { useMemo, useState } from 'react';
import { Check, Eye, Lock, MessageSquarePlus, Sparkles, X } from 'lucide-react';
import type { Card, Player, ResolvedGrid } from '../types/clue';
import type { LogSuggestionInput } from '../store/gameStore';
import { getClockwiseResponders } from '../data/decks';

interface SuggestionModalProps {
  turnNumber: number;
  cards: Card[];
  players: Player[];
  grid: ResolvedGrid;
  lastSuggesterId: string | null;
  onClose: () => void;
  onSubmit: (input: LogSuggestionInput) => void;
}

export const SuggestionModal: React.FC<SuggestionModalProps> = ({
  turnNumber,
  cards,
  players,
  grid,
  lastSuggesterId,
  onClose,
  onSubmit,
}) => {
  // Default suggester: next player clockwise after lastSuggesterId, or first player
  const defaultSuggesterId = useMemo(() => {
    if (!lastSuggesterId) return players[0]?.id ?? 'me';
    const idx = players.findIndex((p) => p.id === lastSuggesterId);
    if (idx === -1) return players[0]?.id ?? 'me';
    return players[(idx + 1) % players.length].id;
  }, [lastSuggesterId, players]);

  const suspects = useMemo(() => cards.filter((c) => c.category === 'suspect'), [cards]);
  const weapons = useMemo(() => cards.filter((c) => c.category === 'weapon'), [cards]);
  const rooms = useMemo(() => cards.filter((c) => c.category === 'room'), [cards]);

  const [suggesterId, setSuggesterId] = useState<string>(defaultSuggesterId);
  const [suspectId, setSuspectId] = useState<string>(suspects[0]?.id ?? 's1');
  const [weaponId, setWeaponId] = useState<string>(weapons[0]?.id ?? 'w1');
  const [roomId, setRoomId] = useState<string>(rooms[0]?.id ?? 'r1');

  const responders = useMemo(
    () => getClockwiseResponders(players, suggesterId),
    [players, suggesterId],
  );

  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [showerId, setShowerId] = useState<string | null>(null);
  const [nobodyShowed, setNobodyShowed] = useState<boolean>(false);
  const [shownCardId, setShownCardId] = useState<string | null>(null);

  const suggester = players.find((p) => p.id === suggesterId) ?? players[0];
  const shower = showerId ? players.find((p) => p.id === showerId) : null;

  const handleSelectSuggester = (newSuggesterId: string) => {
    setSuggesterId(newSuggesterId);
    setPassedIds([]);
    setShowerId(null);
    setNobodyShowed(false);
    setShownCardId(null);
  };

  // Smart clockwise selection: tapping who showed auto-marks earlier clockwise players as Passed!
  const handleSelectShower = (targetPlayerId: string) => {
    if (showerId === targetPlayerId) {
      setShowerId(null);
      setShownCardId(null);
      return;
    }
    const nextResponders = getClockwiseResponders(players, suggesterId);
    const idx = nextResponders.findIndex((p) => p.id === targetPlayerId);
    const autoPassed = idx > 0 ? nextResponders.slice(0, idx).map((p) => p.id) : [];

    setNobodyShowed(false);
    setShowerId(targetPlayerId);
    setPassedIds(autoPassed);

    // If Suggester is Me (or Shower is Me!), we know which card was shown — prompt selection
    // Otherwise default to null (3-card private constraint)
    setShownCardId(null);
  };

  const handleSelectNobodyShowed = () => {
    const nextVal = !nobodyShowed;
    setNobodyShowed(nextVal);
    setShowerId(null);
    setShownCardId(null);
    if (nextVal) {
      setPassedIds(responders.map((p) => p.id));
    } else {
      setPassedIds([]);
    }
  };

  const toggleManualPass = (playerId: string) => {
    setNobodyShowed(false);
    if (showerId === playerId) {
      setShowerId(null);
      setShownCardId(null);
    }
    setPassedIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId],
    );
  };

  const selectedCards = useMemo(() => {
    const s = cards.find((c) => c.id === suspectId);
    const w = cards.find((c) => c.id === weaponId);
    const r = cards.find((c) => c.id === roomId);
    return [s, w, r].filter((c): c is Card => Boolean(c));
  }, [cards, roomId, suspectId, weaponId]);

  const isShownToMeOrByMe = Boolean(
    shower && (suggester?.isMe || shower.isMe),
  );

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      suggesterId,
      suspectId,
      weaponId,
      roomId,
      passedPlayerIds: passedIds,
      showerId,
      shownCardId: showerId ? shownCardId : null,
    });
    onClose();
  };

  const isCardOwned = (cardId: string) =>
    players.some((p) => grid[cardId]?.[p.id]?.status === 'yes');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleRecord}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92dvh] bg-[#161922] border-t sm:border border-[#D4AF37]/40 rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Sticky Drawer Header */}
        <div className="shrink-0 px-4 py-3 bg-[#1A1D24] border-b border-[#2B303E] flex items-center justify-between">
          <div>
            <div className="font-mono-grid text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
              Turn #{turnNumber}
            </div>
            <h2 className="font-serif-editorial text-lg font-bold text-[#F7F3E8]">
              Log Suggestion
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggestion logger"
            className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#949BA8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto noir-scroll p-4 space-y-5">
          {/* 1. Who Suggested */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              1. Who Made the Suggestion?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {players.map((p) => {
                const active = p.id === suggesterId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectSuggester(p.id)}
                    className={`min-h-[46px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      active
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F7F3E8] shadow-[0_0_12px_rgba(212,175,55,0.2)]'
                        : 'bg-[#111318] border-[#2B303E] text-[#C8C2B4]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Suggested Trio (Suspect + Weapon + Room) */}
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              2. Suspect • Weapon • Room Named
            </div>

            {(
              [
                { title: 'Suspect', items: suspects, val: suspectId, set: setSuspectId },
                { title: 'Weapon', items: weapons, val: weaponId, set: setWeaponId },
                { title: 'Room', items: rooms, val: roomId, set: setRoomId },
              ] as const
            ).map((group) => (
              <div
                key={group.title}
                className="rounded-xl bg-[#111318] border border-[#2B303E] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#949BA8] uppercase font-semibold">
                    {group.title}
                  </span>
                  <span className="text-[#F3EFE6] font-semibold">
                    {group.items.find((i) => i.id === group.val)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {group.items.map((item) => {
                    const selected = item.id === group.val;
                    const owned = isCardOwned(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          group.set(item.id);
                          // Clear shownCardId if it was pointing to deselected card
                          if (shownCardId === group.val && item.id !== group.val) {
                            setShownCardId(null);
                          }
                        }}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left text-xs font-medium flex items-center justify-between gap-1 transition ${
                          selected
                            ? 'bg-[#D4AF37] border-[#F3D97D] text-[#111318] font-bold'
                            : owned
                              ? 'bg-[#161922] border-[#2B303E]/70 text-[#7D8594]'
                              : 'bg-[#1A1D24] border-[#2B303E] text-[#F3EFE6]'
                        }`}
                      >
                        <span className={`truncate ${!selected && owned ? 'line-through' : ''}`}>
                          {item.name}
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 3. Who Passed & Who Showed (Clockwise Order) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                3. Table Responses (Clockwise)
              </span>
              <span className="text-[11px] text-[#949BA8]">
                Tap who showed (auto-fills passes)
              </span>
            </div>

            <div className="space-y-2">
              {responders.map((player, idx) => {
                const isPassed = passedIds.includes(player.id);
                const isShower = showerId === player.id;

                return (
                  <div
                    key={player.id}
                    className={`rounded-xl border p-2 flex items-center justify-between gap-2 transition ${
                      isShower
                        ? 'bg-[#10B981]/12 border-[#10B981]/60'
                        : isPassed
                          ? 'bg-[#B91C1C]/12 border-[#B91C1C]/45'
                          : 'bg-[#111318] border-[#2B303E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pl-1">
                      <span className="font-mono-grid text-[10px] text-[#7D8594]">
                        {idx + 1}.
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: player.color }}
                      />
                      <span className="text-xs sm:text-sm font-semibold text-[#F3EFE6] truncate">
                        {player.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleManualPass(player.id)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
                          isPassed
                            ? 'bg-[#B91C1C] border-[#F87171] text-white'
                            : 'bg-[#1A1D24] border-[#2B303E] text-[#949BA8]'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        Passed
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectShower(player.id)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
                          isShower
                            ? 'bg-[#10B981] border-[#6EE7B7] text-[#111318] font-bold'
                            : 'bg-[#1A1D24] border-[#2B303E] text-[#C8C2B4]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Showed
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Nobody Showed (Everyone Passed!) */}
              <button
                type="button"
                onClick={handleSelectNobodyShowed}
                className={`w-full min-h-[46px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition ${
                  nobodyShowed
                    ? 'bg-[#B91C1C]/25 border-[#F87171] text-[#FECACA]'
                    : 'bg-[#111318] border-[#2B303E] text-[#949BA8]'
                }`}
              >
                No One Could Show (Everyone Else Passed ❌)
              </button>
            </div>
          </div>

          {/* 4. Card Shown Picker (Exact Card vs 3-Card Constraint) */}
          {shower && (
            <div className="rounded-2xl bg-[#111318] border border-[#D4AF37]/45 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
                  {isShownToMeOrByMe ? (
                    <>
                      <Eye className="w-4 h-4" />
                      Which card did {shower.isMe ? 'you show' : `${shower.name} show you`}?
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      Shown privately to {suggester.name}
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {/* Private 3-Card Constraint Option */}
                <button
                  type="button"
                  onClick={() => setShownCardId(null)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition ${
                    shownCardId === null
                      ? 'bg-[#D4AF37]/18 border-[#D4AF37] text-[#F7F3E8] font-semibold'
                      : 'bg-[#1A1D24] border-[#2B303E] text-[#949BA8]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>
                      Unknown card — save 3-card clue ({shower.name} has ≥1 of these 3)
                    </span>
                  </span>
                  {shownCardId === null && (
                    <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  )}
                </button>

                {/* Specific Card Shown Options */}
                <div className="grid grid-cols-3 gap-2">
                  {selectedCards.map((c) => {
                    const chosen = shownCardId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setShownCardId(c.id)}
                        className={`min-h-[48px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center text-center transition ${
                          chosen
                            ? 'bg-[#10B981] border-[#6EE7B7] text-[#111318] font-bold'
                            : 'bg-[#1A1D24] border-[#2B303E] text-[#F3EFE6]'
                        }`}
                      >
                        <span className="truncate w-full">{c.name}</span>
                        <span className="text-[9px] uppercase opacity-75">
                          {chosen ? 'Confirmed ✓' : 'Saw Card'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Submit Footer */}
        <div className="shrink-0 p-3.5 bg-[#1A1D24] border-t border-[#2B303E] safe-pb space-y-1.5">
          <div className="text-[11px] text-center text-[#949BA8]">
            {passedIds.length > 0
              ? `Marks ❌ on 3 cards for ${passedIds.length} passing player${passedIds.length === 1 ? '' : 's'}`
              : 'No passes marked'}
            {shower
              ? shownCardId
                ? ` • Marks ✅ for ${shower.name}`
                : ` • Adds smart 3-card clue for ${shower.name}`
              : ''}
          </div>
          <button
            type="submit"
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#C89E2B] via-[#D4AF37] to-[#E5C453] text-[#111318] font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(212,175,55,0.3)] active:scale-[0.99] transition"
          >
            <MessageSquarePlus className="w-5 h-5" />
            Save Turn #{turnNumber}
          </button>
        </div>
      </form>
    </div>
  );
};
