// Modais de Perfil simples (foto + nome + @usuario + cor do bonequinho 3D)
// e Sistema de Amigos / Convites ao vivo para o Quarto 3D!

import { useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Check,
  Eye,
  ImagePlus,
  Loader2,
  Search,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import { fileToArtJpeg } from "./artClient";
import type { GlobalOnlinePeer } from "./roomMultiplayer";
import {
  AVATAR_COLORS,
  AVATAR_GENDERS,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES,
  AVATAR_SKIN_TONES,
  AVATAR_SPECIES,
  type AvatarGender,
  type AvatarHairStyle,
  type AvatarSpecies,
  type FriendEntry,
  type RoomInviteEntry,
  type UserProfile,
} from "./supabaseApi";

export function ProfileAvatar({
  profile,
  size = "md",
}: {
  profile: Pick<UserProfile, "displayName" | "username" | "avatarUrl" | "avatarColor"> | null | undefined;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg" ? "h-16 w-16 text-lg" : size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm";
  const color = profile?.avatarColor || "#38bdf8";
  const initials = (profile?.displayName || profile?.username || "G")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  if (profile?.avatarUrl) {
    return (
      <img
        src={profile.avatarUrl}
        alt={profile.displayName}
        className={`${dim} shrink-0 rounded-full object-cover ring-2`}
        style={{ ["--tw-ring-color" as string]: color }}
      />
    );
  }
  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-[#141a38] ring-2 ring-white/25`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}

function CharacterBuilderPreview({
  skinTone,
  gender,
  species = "human",
  hairStyle,
  hairColor,
  headsetColor,
  shirtColor,
}: {
  skinTone: string;
  gender: AvatarGender;
  species?: AvatarSpecies;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  headsetColor: string;
  shirtColor: string;
}) {
  return (
    <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-[#0d1020] ring-1 ring-white/15">
      <svg viewBox="0 0 120 128" className="h-26 w-26">
        {/* Cabelo longo atrás (somente humano) */}
        {species === "human" && hairStyle === "longo" && (
          <path d="M32 48 C30 76 34 94 42 98 L78 98 C86 94 90 76 88 48 Z" fill={hairColor} />
        )}
        {/* Rabo de cavalo atrás (somente humano) */}
        {species === "human" && hairStyle === "rabo" && (
          <ellipse cx="88" cy="58" rx="11" ry="18" transform="rotate(-18 88 58)" fill={hairColor} />
        )}
        {/* Camiseta realista */}
        <path
          d={
            gender === "feminino"
              ? "M38 86 L82 86 L92 106 L82 110 L78 102 L78 124 L42 124 L42 102 L38 110 L28 106 Z"
              : "M34 84 L86 84 L96 106 L84 112 L80 102 L80 124 L40 124 L40 102 L36 112 L24 106 Z"
          }
          fill={shirtColor || "#38bdf8"}
        />
        {/* Pescoço */}
        <rect x="52" y="72" width="16" height="16" rx="6" fill={skinTone} />
        {/* Orelhas / Antenas de Criaturas */}
        {(species === "cat" || species === "fox") && (
          <>
            <polygon points="36,38 42,14 55,30" fill={skinTone} />
            <polygon points="84,38 78,14 65,30" fill={skinTone} />
            <polygon points="40,34 43,21 51,31" fill={species === "fox" ? "#fef3c7" : "#f9a8d4"} />
            <polygon points="80,34 77,21 69,31" fill={species === "fox" ? "#fef3c7" : "#f9a8d4"} />
          </>
        )}
        {species === "dog" && (
          <>
            <ellipse cx="33" cy="55" rx="8" ry="17" fill={skinTone} opacity="0.82" />
            <ellipse cx="87" cy="55" rx="8" ry="17" fill={skinTone} opacity="0.82" />
          </>
        )}
        {species === "bear" && (
          <>
            <circle cx="38" cy="30" r="10" fill={skinTone} />
            <circle cx="82" cy="30" r="10" fill={skinTone} />
            <circle cx="38" cy="30" r="5" fill="#fde68a" opacity="0.5" />
            <circle cx="82" cy="30" r="5" fill="#fde68a" opacity="0.5" />
          </>
        )}
        {species === "alien" && (
          <>
            <line x1="46" y1="30" x2="39" y2="12" stroke={skinTone} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="74" y1="30" x2="81" y2="12" stroke={skinTone} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="39" cy="11" r="4.5" fill="#a3e635" />
            <circle cx="81" cy="11" r="4.5" fill="#a3e635" />
          </>
        )}
        {species === "robot" && (
          <>
            <line x1="60" y1="28" x2="60" y2="12" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="60" cy="11" r="4.5" fill="#38bdf8" />
          </>
        )}
        {species === "frog" && (
          <>
            <circle cx="44" cy="31" r="9.5" fill={skinTone} />
            <circle cx="76" cy="31" r="9.5" fill={skinTone} />
            <circle cx="44" cy="31" r="5.2" fill="#ffffff" />
            <circle cx="76" cy="31" r="5.2" fill="#ffffff" />
            <circle cx="44" cy="31" r="2.8" fill="#111827" />
            <circle cx="76" cy="31" r="2.8" fill="#111827" />
          </>
        )}
        {/* Arco do headset */}
        <path
          d="M32 52 A28 28 0 0 1 88 52"
          fill="none"
          stroke="#181c2b"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Cabeça */}
        <circle cx="60" cy="52" r="24" fill={skinTone} />
        {/* Conchas do headset */}
        <rect x="29" y="45" width="8" height="16" rx="4" fill="#181c2b" stroke={headsetColor} strokeWidth="2" />
        <rect x="83" y="45" width="8" height="16" rx="4" fill="#181c2b" stroke={headsetColor} strokeWidth="2" />
        {/* Cabelo (somente humano) */}
        {species === "human" && hairStyle === "curto" && (
          <path d="M36 48 C36 26 84 26 84 48 C76 38 44 38 36 48 Z" fill={hairColor} />
        )}
        {species === "human" && hairStyle === "arrepiado" && (
          <path
            d="M36 48 L40 24 L50 34 L60 18 L70 34 L80 24 L84 48 C75 38 45 38 36 48 Z"
            fill={hairColor}
          />
        )}
        {species === "human" && hairStyle === "franja" && (
          <path d="M36 52 C35 24 85 24 84 52 C74 38 56 46 36 48 Z" fill={hairColor} />
        )}
        {species === "human" && hairStyle === "longo" && (
          <path d="M36 48 C36 24 84 24 84 48 C72 36 48 36 36 48 Z" fill={hairColor} />
        )}
        {species === "human" && hairStyle === "coque" && (
          <>
            <circle cx="60" cy="20" r="11" fill={hairColor} />
            <path d="M36 48 C36 26 84 26 84 48 C74 38 46 38 36 48 Z" fill={hairColor} />
          </>
        )}
        {species === "human" && hairStyle === "cacheado" && (
          <g fill={hairColor}>
            <circle cx="42" cy="36" r="10" />
            <circle cx="54" cy="28" r="11" />
            <circle cx="68" cy="28" r="11" />
            <circle cx="78" cy="36" r="10" />
            <circle cx="37" cy="48" r="8" />
            <circle cx="83" cy="48" r="8" />
          </g>
        )}
        {species === "human" && hairStyle === "rabo" && (
          <path d="M36 48 C36 26 84 26 84 48 C74 38 46 38 36 48 Z" fill={hairColor} />
        )}
        {/* Rosto conforme espécie */}
        {species === "robot" ? (
          <rect x="40" y="45" width="40" height="14" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
        ) : species === "alien" ? (
          <>
            <ellipse cx="49" cy="52" rx="6.5" ry="9" transform="rotate(-14 49 52)" fill="#05070d" />
            <ellipse cx="71" cy="52" rx="6.5" ry="9" transform="rotate(14 71 52)" fill="#05070d" />
            <circle cx="47" cy="49" r="1.8" fill="#ffffff" />
            <circle cx="69" cy="49" r="1.8" fill="#ffffff" />
          </>
        ) : species !== "frog" ? (
          <>
            <circle cx="51" cy="53" r="3.4" fill="#111827" />
            <circle cx="69" cy="53" r="3.4" fill="#111827" />
            <circle cx="50" cy="51.8" r="1.2" fill="#ffffff" />
            <circle cx="68" cy="51.8" r="1.2" fill="#ffffff" />
          </>
        ) : null}
        {(species === "cat" || species === "dog" || species === "fox" || species === "bear") && (
          <>
            <ellipse cx="60" cy="60" rx="8" ry="5.5" fill="#ffffff" opacity="0.45" />
            <circle cx="60" cy="58" r="2.8" fill={species === "cat" ? "#f472b6" : "#111827"} />
          </>
        )}
        {gender === "feminino" && species === "human" && (
          <>
            <line x1="45" y1="49" x2="49" y2="51" stroke="#111827" strokeWidth="1.6" />
            <line x1="75" y1="49" x2="71" y2="51" stroke="#111827" strokeWidth="1.6" />
            <circle cx="44" cy="59" r="3.5" fill="#f472b6" opacity="0.4" />
            <circle cx="76" cy="59" r="3.5" fill="#f472b6" opacity="0.4" />
          </>
        )}
        <path d="M55 64 Q60 68 65 64" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function ProfileEditModal({
  profile,
  onClose,
  onSaved,
  onAccountDeleted,
}: {
  profile: UserProfile;
  onClose: () => void;
  onSaved: (next: UserProfile) => void;
  onAccountDeleted?: () => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor || "#38bdf8");
  const [skinTone, setSkinTone] = useState(profile.skinTone || "#f3c6a5");
  const [gender, setGender] = useState<AvatarGender>(profile.gender || "masculino");
  const [species, setSpecies] = useState<AvatarSpecies>(profile.species || "human");
  const [hairStyle, setHairStyle] = useState<AvatarHairStyle>(profile.hairStyle || "curto");
  const [hairColor, setHairColor] = useState(profile.hairColor || "#1c1917");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile.avatarUrl);
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function handlePickPhoto(file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const prepared = await fileToArtJpeg(file, 420);
      setAvatarData(prepared.base64);
      setAvatarPreview(prepared.previewUrl);
      setRemoveAvatar(false);
    } catch {
      setError("Não consegui ler essa imagem. Tente JPG, PNG ou WebP.");
    }
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateMyProfile({
        displayName,
        username,
        avatarColor,
        skinTone,
        gender,
        species,
        hairStyle,
        hairColor,
        avatarImageData: avatarData,
        removeAvatar,
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não consegui salvar o perfil agora.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await api.deleteMyAccount();
      onClose();
      onAccountDeleted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não consegui excluir a conta agora.");
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[#15182c] p-5 text-white shadow-2xl ring-1 ring-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
              Meu Perfil
            </h3>
            <p className="text-xs text-white/65">
              Como seus amigos te encontram e te veem no Quarto 3D!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Foto de avatar */}
        <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/6 p-3.5 ring-1 ring-white/10">
          <ProfileAvatar
            profile={{
              displayName,
              username,
              avatarUrl: removeAvatar ? null : avatarPreview,
              avatarColor,
            }}
            size="lg"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-3 py-1.5 text-xs font-extrabold text-[#141a38]"
              >
                <ImagePlus size={13} /> Escolher foto
              </button>
              {avatarPreview && !removeAvatar && (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveAvatar(true);
                    setAvatarData(null);
                  }}
                  className="rounded-full bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/75 hover:bg-white/20"
                >
                  Remover
                </button>
              )}
            </div>
            <p className="text-[11px] text-white/55">
              Aparece no seu perfil e no crachá do seu bonequinho 3D.
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handlePickPhoto(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="text-xs font-bold text-white/80">Nome de perfil</span>
            <input
              type="text"
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ex.: Lucas Gamer"
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-[#ffb627]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-white/80">
              Nome de usuário (@ único pra amigos te acharem)
            </span>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-bold text-white/45">
                @
              </span>
              <input
                type="text"
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, ""))}
                placeholder="lucas_quandt"
                className="w-full rounded-xl border border-white/15 bg-black/35 py-2 pr-3 pl-7 text-sm text-white outline-none focus:border-[#ffb627]"
              />
            </div>
          </label>

          {/* Criador de Bonequinho 3D: Gênero, Tom de pele, Estilo & Cor de cabelo! */}
          <div className="space-y-3 rounded-2xl bg-black/30 p-3.5 ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <CharacterBuilderPreview
                skinTone={skinTone}
                gender={gender}
                species={species}
                hairStyle={hairStyle}
                hairColor={hairColor}
                headsetColor={avatarColor}
                shirtColor={profile.shirtColor || avatarColor}
              />
              <div className="flex-1 space-y-2">
                <p className="text-xs font-extrabold text-[#fde68a]">
                  🧍 Montar meu Bonequinho 3D (Humano ou Criatura!)
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {AVATAR_SPECIES.map((sp) => (
                    <button
                      key={sp.key}
                      type="button"
                      onClick={() => {
                        setSpecies(sp.key);
                        setSkinTone(sp.defaultTone);
                      }}
                      className={`rounded-lg py-1 text-[10px] font-extrabold transition ${
                        species === sp.key
                          ? "bg-emerald-400 text-[#0c1a12]"
                          : "bg-white/10 text-white/80 hover:bg-white/18"
                      }`}
                    >
                      {sp.icon} {sp.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {AVATAR_GENDERS.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => setGender(g.key)}
                      className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                        gender === g.key
                          ? "bg-[#ffb627] text-[#141a38]"
                          : "bg-white/10 text-white/80 hover:bg-white/18"
                      }`}
                    >
                      {g.icon} {g.label}
                    </button>
                  ))}
                </div>
                <div>
                  <span className="text-[11px] font-bold text-white/75">Tom de pele:</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {AVATAR_SKIN_TONES.map((st) => (
                      <button
                        key={st.color}
                        type="button"
                        title={st.label}
                        onClick={() => setSkinTone(st.color)}
                        className={`h-6 w-6 rounded-full ring-1 ring-white/25 transition ${
                          skinTone.toLowerCase() === st.color.toLowerCase()
                            ? "scale-115 ring-2 ring-white"
                            : "opacity-85 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: st.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold text-white/75">Estilo do cabelo:</span>
              <div className="mt-1 grid grid-cols-4 gap-1.5">
                {AVATAR_HAIR_STYLES.map((hs) => (
                  <button
                    key={hs.key}
                    type="button"
                    onClick={() => setHairStyle(hs.key)}
                    className={`rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold transition ${
                      hairStyle === hs.key
                        ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                        : "bg-white/8 text-white/80 hover:bg-white/15"
                    }`}
                  >
                    {hs.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-white/75">Cor do cabelo:</span>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                  <span>Cor livre</span>
                  <input
                    type="color"
                    value={hairColor}
                    onChange={(e) => setHairColor(e.target.value)}
                    className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {AVATAR_HAIR_COLORS.map((hc) => (
                  <button
                    key={hc.color}
                    type="button"
                    title={hc.label}
                    onClick={() => setHairColor(hc.color)}
                    className={`h-6 w-6 rounded-full ring-1 ring-white/25 transition ${
                      hairColor.toLowerCase() === hc.color.toLowerCase()
                        ? "scale-115 ring-2 ring-white"
                        : "opacity-85 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: hc.color }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold text-white/75">
                Cor do headset & brilho do crachá:
              </span>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {AVATAR_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setAvatarColor(col)}
                    className={`h-6 w-6 rounded-full transition ${
                      avatarColor === col ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#15182c]" : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={`Cor ${col}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-300">{error}</p>}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white/80 hover:bg-white/15"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving || deleting}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-5 py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Salvar perfil
          </button>
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          {!confirmDelete ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-white/50">
                Quer começar do zero? Ao excluir a conta, seu e-mail fica livre para criar outro perfil.
              </p>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/25"
              >
                <Trash2 size={13} />
                Excluir conta
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-2xl bg-rose-950/45 p-3.5 ring-1 ring-rose-400/35">
              <p className="text-xs font-bold text-rose-200">
                Tem certeza? Essa ação apaga sua conta permanentemente (coleção, quarto 3D e amizades) e libera seu e-mail para um novo cadastro.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-white/15 disabled:opacity-60"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDeleteAccount()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                  Confirmar exclusão
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatLastActivityPt(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "agora mesmo";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const timeStr = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return `ontem às ${timeStr}`;
  }
  const dateStr = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${dateStr} às ${timeStr}`;
}

export function FriendsSocialModal({
  myProfile,
  friends,
  incoming,
  outgoing,
  invites,
  onlineUsers,
  initialTab = "friends",
  onClose,
  onRefresh,
  onVisitProfile,
  onVisitRoom3D,
  onAcceptInvite,
  onNotify,
}: {
  myProfile: UserProfile | null;
  friends: FriendEntry[];
  incoming: FriendEntry[];
  outgoing: FriendEntry[];
  invites: RoomInviteEntry[];
  onlineUsers?: Map<string, GlobalOnlinePeer>;
  initialTab?: "friends" | "requests" | "search";
  onClose: () => void;
  onRefresh: () => void;
  onVisitProfile: (profile: UserProfile) => void;
  onVisitRoom3D: (profile: UserProfile) => void;
  onAcceptInvite: (invite: RoomInviteEntry) => void;
  onNotify: (msg: string) => void;
}) {
  const [tab, setTab] = useState<"friends" | "requests" | "search">(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<UserProfile[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchErr, setSearchErr] = useState<string | null>(null);

  const friendIds = new Set(friends.map((f) => f.profile.userId));
  const pendingIds = new Set([
    ...incoming.map((f) => f.profile.userId),
    ...outgoing.map((f) => f.profile.userId),
  ]);

  async function handleSearch() {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchErr("Digite pelo menos 2 letras do @usuario ou nome.");
      return;
    }
    setSearching(true);
    setSearchErr(null);
    try {
      const list = await api.searchProfiles(q);
      setResults(list);
      if (list.length === 0) {
        setSearchErr("Nenhum jogador encontrado com esse @usuario ou nome.");
      }
    } catch (err) {
      setSearchErr(err instanceof Error ? err.message : "Erro ao buscar jogadores.");
    } finally {
      setSearching(false);
    }
  }

  async function handleSendRequest(target: UserProfile) {
    setBusyId(target.userId);
    try {
      await api.sendFriendRequest(target.userId);
      onNotify(`Pedido de amizade enviado para @${target.username}!`);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Não consegui enviar o pedido.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAccept(entry: FriendEntry) {
    setBusyId(entry.friendshipId);
    try {
      await api.acceptFriendRequest(entry.friendshipId);
      onNotify(`Agora você e @${entry.profile.username} são amigos!`);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Não consegui aceitar agora.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(entry: FriendEntry) {
    setBusyId(entry.friendshipId);
    try {
      await api.removeFriendship(entry.friendshipId);
      onNotify(
        entry.direction === "friend"
          ? `@${entry.profile.username} removido da lista de amigos.`
          : "Pedido removido.",
      );
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Erro ao remover.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleInviteToMyRoom(friend: UserProfile) {
    setBusyId(`inv-${friend.userId}`);
    try {
      await api.sendRoomInvite(
        friend.userId,
        `${myProfile?.displayName || "Seu amigo"} te chamou pro Quarto 3D!`,
      );
      onNotify(`Convite ao vivo enviado para @${friend.username}!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Não consegui enviar o convite.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDismissInvite(inviteId: string) {
    setBusyId(inviteId);
    try {
      await api.dismissRoomInvite(inviteId);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  const badgeCount = incoming.length + invites.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-[#15182c] text-white shadow-2xl ring-1 ring-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users size={20} className="text-[#ffb627]" />
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold">
                Amigos & Visitas no Quarto 3D
              </h3>
              {myProfile && (
                <p className="text-[11px] text-white/60">
                  Seu usuário: <b className="text-[#ffd166]">@{myProfile.username}</b> · Passe pros amigos te adicionarem!
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Abas */}
        <div className="grid grid-cols-3 gap-1.5 px-5 pt-3">
          <button
            type="button"
            onClick={() => setTab("friends")}
            className={`rounded-xl py-2 text-xs font-extrabold transition ${
              tab === "friends"
                ? "bg-[#ffb627] text-[#141a38]"
                : "bg-white/8 text-white/75 hover:bg-white/12"
            }`}
          >
            Amigos ({friends.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`relative rounded-xl py-2 text-xs font-extrabold transition ${
              tab === "requests"
                ? "bg-[#ffb627] text-[#141a38]"
                : "bg-white/8 text-white/75 hover:bg-white/12"
            }`}
          >
            Convites & Pedidos
            {badgeCount > 0 && (
              <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                {badgeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("search")}
            className={`rounded-xl py-2 text-xs font-extrabold transition ${
              tab === "search"
                ? "bg-[#ffb627] text-[#141a38]"
                : "bg-white/8 text-white/75 hover:bg-white/12"
            }`}
          >
            + Adicionar
          </button>
        </div>

        {/* Conteúdo */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {tab === "friends" && (
            <>
              {friends.length === 0 ? (
                <div className="rounded-2xl bg-white/5 p-6 text-center">
                  <Users size={30} className="mx-auto text-white/35" />
                  <p className="mt-2 text-sm font-bold text-white/85">
                    Você ainda não adicionou amigos.
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    Busque pelo @usuario na aba “+ Adicionar” pra visitar coleções e andar juntos no Quarto 3D!
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("search")}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38]"
                  >
                    <UserPlus size={14} /> Buscar amigos
                  </button>
                </div>
              ) : (
                [...friends]
                  .sort((a, b) => {
                    const oa = onlineUsers?.get(a.profile.userId);
                    const ob = onlineUsers?.get(b.profile.userId);
                    const sa = oa ? (oa.status === "in_own_room" ? 2 : 1) : 0;
                    const sb = ob ? (ob.status === "in_own_room" ? 2 : 1) : 0;
                    return sb - sa;
                  })
                  .map((entry) => {
                    const online = onlineUsers?.get(entry.profile.userId);
                    const isInOwnRoom = online?.status === "in_own_room";
                    const isOnline = Boolean(online);
                    return (
                  <div
                    key={entry.friendshipId}
                    className={`rounded-2xl p-3 ring-1 ${
                      isInOwnRoom
                        ? "bg-purple-500/12 ring-purple-400/45"
                        : isOnline
                          ? "bg-emerald-500/8 ring-emerald-400/30"
                          : "bg-white/6 ring-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative shrink-0">
                          <ProfileAvatar profile={entry.profile} size="md" />
                          <span
                            title={
                              isInOwnRoom
                                ? "Online no Quarto 3D agora!"
                                : isOnline
                                  ? "Online na aplicação"
                                  : "Offline"
                            }
                            className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-[#15182c] ${
                              isInOwnRoom
                                ? "animate-pulse bg-purple-400"
                                : isOnline
                                  ? "bg-emerald-400"
                                  : "bg-slate-500"
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-extrabold">
                              {entry.profile.displayName}
                            </p>
                            {isInOwnRoom ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/25 px-2 py-0.5 text-[10px] font-extrabold text-purple-200 ring-1 ring-purple-400/45">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-300" />
                                No Quarto 3D agora!
                              </span>
                            ) : isOnline ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                Online
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-white/40">
                                Offline
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-white/60">
                            @{entry.profile.username}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-white/55">
                            <span>
                              {isOnline
                                ? "🟢 Online agora"
                                : entry.profile.lastSeenAt
                                  ? `🕒 Último acesso: ${formatLastActivityPt(entry.profile.lastSeenAt)}`
                                  : "🕒 Sem acesso recente"}
                            </span>
                            <span>
                              {isInOwnRoom
                                ? "🚪 No quarto agora"
                                : entry.profile.lastRoomAt
                                  ? `🚪 Última vez no quarto: ${formatLastActivityPt(entry.profile.lastRoomAt)}`
                                  : "🚪 Ainda não entrou no quarto"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === entry.friendshipId}
                        title="Remover amigo"
                        onClick={() => void handleRemove(entry)}
                        className="rounded-full bg-white/8 p-1.5 text-white/50 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onVisitProfile(entry.profile);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
                      >
                        <Eye size={12} /> Ver perfil / jogos
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onVisitRoom3D(entry.profile);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                      >
                        <BookOpen size={12} /> {isInOwnRoom ? "Tocar campainha no Quarto 3D" : "Entrar no Quarto 3D"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `inv-${entry.profile.userId}`}
                        onClick={() => void handleInviteToMyRoom(entry.profile)}
                        className="inline-flex items-center gap-1 rounded-full bg-purple-500/25 px-3 py-1.5 text-[11px] font-extrabold text-purple-200 ring-1 ring-purple-400/40 hover:bg-purple-500/35 disabled:opacity-50"
                      >
                        <Send size={12} /> Convidar pro meu quarto
                      </button>
                    </div>
                  </div>
                    );
                  })
              )}
            </>
          )}

          {tab === "requests" && (
            <div className="space-y-4">
              {/* Convites ao vivo pro Quarto 3D */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-purple-300">
                  <Bell size={13} /> Convites ao vivo pro Quarto 3D ({invites.length})
                </p>
                {invites.length === 0 ? (
                  <p className="rounded-xl bg-white/5 px-3 py-2.5 text-xs text-white/55">
                    Nenhum convite de Quarto 3D agora.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {invites.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-purple-500/15 p-3 ring-1 ring-purple-400/40"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <ProfileAvatar profile={inv.hostProfile} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-white">
                              {inv.hostProfile.displayName} (@{inv.hostProfile.username})
                            </p>
                            <p className="truncate text-[11px] text-purple-200/85">
                              {inv.message || "Te convidou pro Quarto 3D!"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onAcceptInvite(inv);
                            }}
                            className="rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                          >
                            Entrar agora
                          </button>
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => void handleDismissInvite(inv.id)}
                            className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pedidos de amizade recebidos */}
              <div>
                <p className="mb-2 text-xs font-extrabold text-emerald-300">
                  Pedidos de amizade recebidos ({incoming.length})
                </p>
                {incoming.length === 0 ? (
                  <p className="rounded-xl bg-white/5 px-3 py-2.5 text-xs text-white/55">
                    Nenhum pedido pendente.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {incoming.map((entry) => (
                      <div
                        key={entry.friendshipId}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/6 p-3 ring-1 ring-white/10"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <ProfileAvatar profile={entry.profile} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold">
                              {entry.profile.displayName}
                            </p>
                            <p className="truncate text-[11px] text-white/60">
                              @{entry.profile.username}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === entry.friendshipId}
                            onClick={() => void handleAccept(entry)}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1.5 text-[11px] font-extrabold text-[#0b1f14]"
                          >
                            <Check size={12} /> Aceitar
                          </button>
                          <button
                            type="button"
                            disabled={busyId === entry.friendshipId}
                            onClick={() => void handleRemove(entry)}
                            className="rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/75"
                          >
                            Recusar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pedidos enviados */}
              {outgoing.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-extrabold text-white/65">
                    Pedidos enviados aguardando ({outgoing.length})
                  </p>
                  <div className="space-y-2">
                    {outgoing.map((entry) => (
                      <div
                        key={entry.friendshipId}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/5 p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ProfileAvatar profile={entry.profile} size="sm" />
                          <p className="truncate text-xs font-bold">
                            {entry.profile.displayName}{" "}
                            <span className="text-white/55">@{entry.profile.username}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === entry.friendshipId}
                          onClick={() => void handleRemove(entry)}
                          className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/70"
                        >
                          Cancelar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "search" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-white/45"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSearch();
                    }}
                    placeholder="Digite o @usuario ou nome do amigo..."
                    className="w-full rounded-xl border border-white/15 bg-black/35 py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-[#ffb627]"
                  />
                </div>
                <button
                  type="button"
                  disabled={searching}
                  onClick={() => void handleSearch()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
                >
                  {searching ? <Loader2 size={13} className="animate-spin" /> : "Buscar"}
                </button>
              </div>

              {searchErr && <p className="text-xs font-semibold text-amber-300">{searchErr}</p>}

              <div className="space-y-2">
                {results.map((prof) => {
                  const isFriend = friendIds.has(prof.userId);
                  const isPending = pendingIds.has(prof.userId);
                  return (
                    <div
                      key={prof.userId}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white/6 p-3 ring-1 ring-white/10"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ProfileAvatar profile={prof} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold">{prof.displayName}</p>
                          <p className="truncate text-[11px] text-white/60">@{prof.username}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onVisitProfile(prof);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
                        >
                          <Eye size={12} /> Ver perfil
                        </button>
                        {isFriend ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                            <UserCheck size={12} /> Amigo
                          </span>
                        ) : isPending ? (
                          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/65">
                            Pendente
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === prof.userId}
                            onClick={() => void handleSendRequest(prof)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                          >
                            <UserPlus size={12} /> Adicionar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
