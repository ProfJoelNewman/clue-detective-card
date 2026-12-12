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

  const isShownToMeOrByMe = Boolean(shower && (suggester?.isMe || shower.isMe));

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
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleRecord}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92dvh] bg-[#262E40] border-t sm:border border-[#EAC14D]/60 rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Sticky Drawer Header */}
        <div className="shrink-0 px-4 py-3 bg-[#2C3447] border-b border-[#44506B] flex items-center justify-between">
          <div>
            <div className="font-mono-grid text-[11px] font-bold uppercase tracking-widest text-[#F5D36C]">
              Turn #{turnNumber}
            </div>
            <h2 className="font-serif-editorial text-lg font-bold text-[#FCFBF7]">
              Log Suggestion
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggestion logger"
            className="w-11 h-11 rounded-xl bg-[#222836] border border-[#44506B] flex items-center justify-center text-[#CBD3E3] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto noir-scroll p-4 space-y-5">
          {/* 1. Who Suggested */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#F5D36C]">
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
                    className={`min-h-[46px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      active
                        ? 'bg-[#EAC14D]/25 border-[#EAC14D] text-[#FCFBF7] shadow-[0_0_12px_rgba(234,193,77,0.22)]'
                        : 'bg-[#222836] border-[#44506B] text-[#E6ECF5]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-1 ring-white/30 shrink-0"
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
            <div className="text-xs font-bold uppercase tracking-wider text-[#F5D36C]">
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
                className="rounded-xl bg-[#222836] border border-[#44506B] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD3E3] uppercase font-bold">
                    {group.title}
                  </span>
                  <span className="text-[#FCFBF7] font-bold">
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
                          if (shownCardId === group.val && item.id !== group.val) {
                            setShownCardId(null);
                          }
                        }}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-1 transition ${
                          selected
                            ? 'bg-[#EAC14D] border-[#FEF08A] text-[#171C26] font-extrabold'
                            : owned
                              ? 'bg-[#252C3E] border-[#3E4963] text-[#9BA7BF]'
                              : 'bg-[#2E374B] border-[#4A5775] text-[#FCFBF7]'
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
              <span className="text-xs font-bold uppercase tracking-wider text-[#F5D36C]">
                3. Table Responses (Clockwise)
              </span>
              <span className="text-[11px] font-medium text-[#CBD3E3]">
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
                        ? 'bg-[#10B981]/20 border-[#34D399]'
                        : isPassed
                          ? 'bg-[#EF4444]/18 border-[#F87171]/70'
                          : 'bg-[#222836] border-[#44506B]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pl-1">
                      <span className="font-mono-grid text-xs font-semibold text-[#CBD3E3]">
                        {idx + 1}.
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full ring-1 ring-white/30 shrink-0"
                        style={{ backgroundColor: player.color }}
                      />
                      <span className="text-xs sm:text-sm font-bold text-[#FCFBF7] truncate">
                        {player.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleManualPass(player.id)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${
                          isPassed
                            ? 'bg-[#DC2626] border-[#FCA5A5] text-white'
                            : 'bg-[#2E374B] border-[#4A5775] text-[#DCE2EE]'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        Passed
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectShower(player.id)}
                        className={`min-h-[44px] px-3 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${
                          isShower
                            ? 'bg-[#10B981] border-[#A7F3D0] text-[#111827]'
                            : 'bg-[#2E374B] border-[#4A5775] text-[#E6ECF5]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Showed
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleSelectNobodyShowed}
                className={`w-full min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                  nobodyShowed
                    ? 'bg-[#DC2626]/30 border-[#FCA5A5] text-white'
                    : 'bg-[#222836] border-[#44506B] text-[#DCE2EE]'
                }`}
              >
                No One Could Show (Everyone Else Passed ❌)
              </button>
            </div>
          </div>

          {/* 4. Card Shown Picker */}
          {shower && (
            <div className="rounded-2xl bg-[#222836] border border-[#EAC14D]/65 p-3.5 space-y-3">
              <div className="text-xs font-bold text-[#F5D36C] flex items-center gap-1.5">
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

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setShownCardId(null)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition ${
                    shownCardId === null
                      ? 'bg-[#EAC14D]/22 border-[#EAC14D] text-[#FCFBF7] font-bold'
                      : 'bg-[#2E374B] border-[#4A5775] text-[#DCE2EE]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#EAC14D] shrink-0" />
                    <span>
                      Unknown card — save 3-card clue ({shower.name} has ≥1 of these 3)
                    </span>
                  </span>
                  {shownCardId === null && (
                    <Check className="w-4 h-4 text-[#EAC14D] shrink-0" />
                  )}
                </button>

                <div className="grid grid-cols-3 gap-2">
                  {selectedCards.map((c) => {
                    const chosen = shownCardId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setShownCardId(c.id)}
                        className={`min-h-[48px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center text-center transition ${
                          chosen
                            ? 'bg-[#10B981] border-[#A7F3D0] text-[#111827]'
                            : 'bg-[#2E374B] border-[#4A5775] text-[#FCFBF7]'
                        }`}
                      >
                        <span className="truncate w-full">{c.name}</span>
                        <span className="text-[10px] uppercase opacity-85">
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
        <div className="shrink-0 p-3.5 bg-[#2C3447] border-t border-[#44506B] safe-pb space-y-1.5">
          <div className="text-xs text-center font-medium text-[#CBD3E3]">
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
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#D4A734] via-[#EAC14D] to-[#F5D36C] text-[#171C26] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(234,193,77,0.32)] active:scale-[0.99] transition"
          >
            <MessageSquarePlus className="w-5 h-5" />
            Save Turn #{turnNumber}
          </button>
        </div>
      </form>
    </div>
  );
};
