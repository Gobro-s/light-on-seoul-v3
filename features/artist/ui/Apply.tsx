"use client";

import { useState, type ChangeEvent } from "react";
import { look, Button, Chip, GoboStage, Icon, ListRow, Stepper, Tag, TextField, Thumb } from "@/shared/ui";
import {
  alleyById,
  alleys,
  devicesOf,
  feeDue,
  feeUnit,
  nextQuarter,
  ROTATE_MIN,
  SLOTS_PER_DEVICE,
  split,
  trackLabel,
  won,
  worksPerAlley,
  type Artist,
  type Track,
} from "@/entities/bonseon/data";
import { maskName, maskPhone, sendLive, themeOf, type LiveApplication, type LiveState } from "@/shared/demo/live";
import { applicationsOf, baseOf, ownerOf } from "../model";
import { Choice, Notice, Row, Section } from "./parts";
import { ArtistShell } from "./Shell";
import s from "../artist.module.css";

const exhibitSteps = ["골목", "갈래", "자격", "작품", "참가비"] as const;
const goodsSteps = ["상품", "참가비"] as const;
const sampleImage = "/demo/art-1.jpg";
/** 작품 칸마다 다른 예시 그림(public/s/art) */
const sampleArt = (k: number) => `/s/art/${String(k + 1).padStart(2, "0")}.jpg`;
/** 심사위원이 칸을 채우지 않고 넘어가도록 "예시 그림 쓰기"가 함께 넣는 글 */
const sampleTitles = ["방학천의 불빛", "귀갓길의 불빛", "골목 끝의 불빛", "정류장의 불빛"];
const payNote = "시연용 결제입니다. 실제 결제나 카드 정보 입력은 없습니다.";

const trackText: Record<Track, string> = {
  prep: "발표 이력이 없는 작가입니다. 전공생·졸업예정자도 됩니다. 첫 참여 분기 참가비는 면제입니다.",
  youth: "만 39세 이하, 첫 발표는 했고 개인전은 2회 전인 작가입니다.",
};
const proofText: Record<Track, string> = {
  prep: '재학·졸업예정증명서 또는 "공식 발표 이력 없음" 확약서',
  youth: "신분증(나이), 약력, 첫 발표 도록·리플릿·안내·보도 링크 1건",
};

type Solo = "0" | "1" | "2+";

export function Apply() {
  return (
    <ArtistShell title="공모 신청" active="신청" guest>
      {({ artist, live }) => <ApplyFlow key={artist?.id ?? "guest"} artist={artist} live={live} />}
    </ArtistShell>
  );
}

function ApplyFlow({ artist, live }: { artist: Artist | null; live: LiveState | null }) {
  const owner = ownerOf(artist);
  const mine = applicationsOf(artist, owner, live);
  const goodsMode = artist?.kind === "goods";
  // 예비작가가 우리 골목에서 한 번 전시하면 그게 첫 발표(본선 설계 4장). 청년작가는 이미 첫 발표가 있음
  const shownHere = artist?.track === "prep";

  const [step, setStepRaw] = useState(0);
  const setStep = (n: number) => {
    setStepRaw(n);
    window.scrollTo(0, 0);
  };
  const [done, setDone] = useState<LiveApplication | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [alleyId, setAlleyId] = useState(artist?.alleyId ?? "");
  const [track, setTrack] = useState<Track | "">("");
  const [age, setAge] = useState(artist ? String(artist.age) : "");
  const [shown, setShown] = useState<boolean | null>(artist?.kind === "exhibit" ? true : null);
  const [firstShow, setFirstShow] = useState(shownHere ? "Light On Seoul 2026년 4분기(시범) 골목 전시" : "");
  const [solo, setSolo] = useState<Solo | "">(artist?.kind === "exhibit" ? "0" : "");
  const [proofs, setProofs] = useState<string[]>([]);
  const [image, setImage] = useState("");
  /** 전시 작가: 조명 1대에 올릴 작품 4점 */
  const [pieces, setPieces] = useState(() => Array.from({ length: SLOTS_PER_DEVICE }, () => ({ image: "", title: "" })));
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const steps = goodsMode ? goodsSteps : exhibitSteps;
  const alley = alleyById(alleyId);
  const ageN = Number(age);
  const priceN = Number(price) || 0;

  // 자격 판정: 맞지 않으면 다른 갈래를 안내
  const check = (() => {
    if (!track || !age || shown === null || !solo || (shown && !firstShow.trim())) return { ok: false as const, msg: "" };
    if (track === "prep") {
      if (shown) return { ok: false as const, msg: "첫 발표 이력이 있어 예비작가가 아닙니다.", other: ageN <= 39 && solo !== "2+" ? ("youth" as const) : undefined };
      return { ok: true as const };
    }
    if (!shown) return { ok: false as const, msg: "첫 발표 이력이 없으면 예비작가 갈래입니다.", other: "prep" as const };
    if (ageN > 39) return { ok: false as const, msg: "청년작가는 공고 마감일 기준 만 39세 이하입니다." };
    if (solo === "2+") return { ok: false as const, msg: "개인전이 2회 이상이면 청년작가 갈래가 아닙니다." };
    return { ok: true as const };
  })();

  // 참가비: 다음 분기는 우리 사업 참여 분기 수가 하나 늘어난다
  const fee = feeDue({
    ...(artist ?? { id: "guest", name: "", age: ageN, field: "" }),
    kind: goodsMode ? "goods" : "exhibit",
    track: track || undefined,
    quarters: (artist?.quarters ?? 0) + 1,
  });

  const canNext = goodsMode
    ? [!!image && !!title && priceN > 0 && Number(qty) > 0, true][step]
    : [!!alleyId, !!track, check.ok && (!!artist || (!!name.trim() && !!phone.trim())), pieces.every((p) => !!p.image && !!p.title.trim()), true][step];

  const setPiece = (k: number, v: Partial<(typeof pieces)[number]>) => setPieces((ps) => ps.map((p, i) => (i === k ? { ...p, ...v } : p)));

  /** to: 상품 사진 "image", 증빙 "proof", 작품 칸 번호 */
  function pickFile(e: ChangeEvent<HTMLInputElement>, to: "image" | "proof" | number) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    if (typeof to === "number") setPiece(to, { image: URL.createObjectURL(files[0]) });
    else if (to === "image") setImage(URL.createObjectURL(files[0]));
    else setProofs((p) => [...p, ...files.map((f) => f.name)]);
    e.target.value = "";
  }

  // 운영사 심사 목록으로 보낸다. 그림·증빙 파일은 보내지 않고 글자만, 계정 없는 사람의 이름·연락처는 가린 값
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const next = await sendLive({
        type: "apply",
        application: {
          owner,
          kind: goodsMode ? "goods" : "exhibit",
          alleyId: goodsMode ? "" : alleyId,
          claimedTrack: goodsMode ? undefined : (track as Track),
          name: artist ? artist.name : maskName(name),
          phone: artist ? undefined : maskPhone(phone),
          age: ageN,
          firstShow: shown ? firstShow : undefined,
          soloShows: solo === "2+" ? 2 : Number(solo),
          proof: proofs.length ? `파일 ${proofs.length}개(시연에서는 보내지 않음)` : "",
          title: goodsMode ? title : pieces[0].title.trim(),
          works: goodsMode ? undefined : pieces.map((p) => ({ title: p.title.trim() })),
          description: desc,
          price: priceN,
          fee,
          qty: Number(qty) || 0,
        },
      });
      setDone(next.applications.filter((p) => p.owner === owner).at(-1) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "접수하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Done app={done} artist={artist} />;

  const summary = (
    <aside className={look.stack}>
      <div className={look.card}>
        <h3 className={look.h3}>신청 내용</h3>
        <dl className={look.facts}>
          {!goodsMode && <Row k="골목" v={alley ? alley.name : "고르기 전"} />}
          {!goodsMode && <Row k="갈래" v={track ? trackLabel[track] : "고르기 전"} />}
          <Row k={goodsMode ? "상품" : "작품"} v={goodsMode ? title || "올리기 전" : `${pieces.filter((p) => p.image && p.title.trim()).length}/${SLOTS_PER_DEVICE}점`} />
          {priceN > 0 && <Row k="판매가" v={won(priceN)} />}
          <Row k="참가비" v={goodsMode || track ? won(fee) : "갈래를 고르면 나옵니다"} />
        </dl>
      </div>
      {mine.length > 0 && (
        <div className={look.card}>
          <h3 className={look.h3}>신청 현황</h3>
          <ul className={look.rows}>
            {mine.map((p) => (
              <ListRow key={p.id}
                title={p.title ?? (p.alleyId ? alleyById(p.alleyId)?.name : "상품")}
                sub={<>{p.track ? trackLabel[p.track] : p.kind === "goods" ? "굿즈" : ""} · 심사 <span className={s.nowrap}>{nextQuarter.review}</span></>}
                end={<Tag tone={p.status === "통과" ? "inverse" : "accent"}>{p.status}</Tag>}
              />
            ))}
          </ul>
        </div>
      )}
    </aside>
  );

  return (
    <div className={`${s.cols} ${artist ? "" : s.guest}`}>
      <div className={look.stack}>
        <div className={look.titleBlock}>
          <h2 className={look.h2}>{nextQuarter.label} {goodsMode ? "굿즈 공모" : "공모"} {live?.callOpen && <Tag tone="inverse">공모 중</Tag>}</h2>
          <p className={look.sub}>
            {goodsMode
              ? "골목 테마와 한국적 느낌의 창작 상품을 받습니다. 서울시가 사서 가게 뽑기에 넣고, 온라인에서도 팝니다."
              : "서울시가 골목마다 정한 테마에 맞춰 바닥에 비출 작품을 받습니다."}
          </p>
        </div>
        <Stepper steps={steps} current={step} />

        {!goodsMode && step === 0 && (
          <Section title="전시할 골목을 고릅니다">
            <div className={s.choices}>
              {alleys.map((a) => (
                <Choice key={a.id} on={alleyId === a.id} onClick={() => setAlleyId(a.id)} title={a.name}
                  lines={[`테마 "${themeOf(a, live)}"`, `${a.dong} · ${a.route} · ${a.lengthM}m · 작가 ${devicesOf(a.id).length}명 · 작품 ${worksPerAlley(a.id)}점`]} />
              ))}
            </div>
          </Section>
        )}

        {!goodsMode && step === 1 && (
          <Section title="갈래를 고릅니다">
            <div className={s.choices}>
              {(["prep", "youth"] as const).map((t) => (
                <Choice key={t} on={track === t} onClick={() => setTrack(t)} title={trackLabel[t]} lines={[trackText[t]]} />
              ))}
            </div>
            <p className={look.notice}>골목마다 예비작가 60%, 청년작가 40%를 뽑습니다.</p>
          </Section>
        )}

        {!goodsMode && step === 2 && track && (
          <Section title={`${trackLabel[track]} 자격을 확인합니다`}>
            {!artist && (
              <>
                <TextField label="이름" hint="예: 홍길동" value={name} onChange={(e) => setName(e.target.value)} />
                <TextField label="연락처" hint="예: 010-1234-5678" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </>
            )}
            <TextField label="만 나이" hint="예: 27" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))} />
            <fieldset className={s.fieldset}>
              <legend>학교 밖 공개 발표</legend>
              <div className={s.chips}>
                <Chip selected={shown === false} disabled={shownHere} onClick={() => setShown(false)}>없음</Chip>
                <Chip selected={shown === true} onClick={() => setShown(true)}>있음</Chip>
              </div>
              {shown && (
                <TextField label="첫 발표" hint='예: 2025년 5월 단체전 "작은 방"' value={firstShow} readOnly={shownHere} onChange={(e) => setFirstShow(e.target.value)} />
              )}
              <p className={look.notice}>
                {shownHere ? "이번 분기 Light On Seoul 골목 전시가 첫 발표 이력입니다." : "학내 졸업전·학위청구전은 발표로 세지 않습니다."}
              </p>
            </fieldset>
            <fieldset className={s.fieldset}>
              <legend>개인전 횟수</legend>
              <div className={s.chips}>
                {(["0", "1", "2+"] as const).map((v) => (
                  <Chip key={v} selected={solo === v} onClick={() => setSolo(v)}>{v === "2+" ? "2회 이상" : `${v}회`}</Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className={s.fieldset}>
              <legend>증빙</legend>
              <p className={look.caption}>{proofText[track]}</p>
              <label className={`${s.fileBtn}`}>
                <Button mode="outlined" full tabIndex={-1} aria-hidden><Icon name="문서" size={20} />증빙 파일 고르기</Button>
                <input type="file" multiple aria-label="증빙 파일 고르기" onChange={(e) => pickFile(e, "proof")} />
              </label>
              {proofs.length > 0 && <p className={look.body}>{proofs.join(", ")}</p>}
            </fieldset>
            {check.ok && (
              <Notice>{trackLabel[track]} 자격에 맞습니다.</Notice>
            )}
            {!check.ok && check.msg && (
              <Notice icon="신청">
                <b>{check.msg}</b>
                {"other" in check && check.other ? (
                  <Button mode="outlined" size="small" onClick={() => setTrack(check.other!)}>{trackLabel[check.other]} 갈래로 바꾸기</Button>
                ) : (
                  <span>이번 공모의 신청 대상이 아닙니다.</span>
                )}
              </Notice>
            )}
          </Section>
        )}

        {((!goodsMode && step === 3) || (goodsMode && step === 0)) && (
          <Section title={goodsMode ? "상품을 올립니다" : `작품 ${SLOTS_PER_DEVICE}점을 올립니다`}>
            {goodsMode ? (
              <>
                <div className={s.media}>
                  {image ? (
                    <Thumb src={image} alt="고른 상품 사진" />
                  ) : (
                    <div className={`${look.card} ${look.caption}`}>상품 사진을 고르면 미리보기가 나옵니다.</div>
                  )}
                  <div className={look.stack}>
                    <div className={s.pair}>
                      <label className={s.fileBtn}>
                        <Button mode="outlined" full tabIndex={-1} aria-hidden><Icon name="더하기" size={20} />파일 고르기</Button>
                        <input type="file" accept="image/*" aria-label="상품 사진 고르기" onChange={(e) => pickFile(e, "image")} />
                      </label>
                      <Button mode="tonal" full onClick={() => { setImage(sampleImage); setTitle((v) => v || "골목 불빛 아크릴 키링"); setDesc((v) => v || "골목 가로등 불빛을 담은 키링입니다."); setPrice((v) => v || "9000"); setQty((v) => v || "50"); }}>예시 그림 쓰기</Button>
                    </div>
                    <p className={look.caption}>사진 1장, 정면이 보이게 올립니다.</p>
                  </div>
                </div>
                <TextField label="상품 이름" hint="예: 골목 불빛 아크릴 키링" value={title} onChange={(e) => setTitle(e.target.value)} />
              </>
            ) : (
              <>
                <p className={look.notice}>작가 1명이 조명 1대를 맡아 작품 {SLOTS_PER_DEVICE}점을 {ROTATE_MIN}분마다 바꿔 비춥니다. 고보판으로 만들어 바닥에 비추니 가는 선은 뭉개질 수 있습니다.</p>
                <ol className={s.pieces}>
                  {pieces.map((p, k) => (
                    <li key={k} className={s.piece}>
                      <GoboStage>
                        {p.image ? <Thumb src={p.image} alt={`${k + 1}번 작품 미리보기`} round /> : <span className={s.floor}>{k + 1}번 작품</span>}
                      </GoboStage>
                      <label className={s.fileBtn}>
                        <Button mode="outlined" full tabIndex={-1} aria-hidden><Icon name="더하기" size={20} />파일 고르기</Button>
                        <input type="file" accept="image/*" aria-label={`${k + 1}번 작품 파일 고르기`} onChange={(e) => pickFile(e, k)} />
                      </label>
                      <TextField label={`${k + 1}번 작품 제목`} hint={k ? undefined : "예: 방학천의 불빛"} value={p.title} onChange={(e) => setPiece(k, { title: e.target.value })} />
                    </li>
                  ))}
                </ol>
                <Button mode="tonal" onClick={() => { setPieces((ps) => ps.map((p, k) => ({ image: p.image || sampleArt(k), title: p.title || sampleTitles[k % sampleTitles.length] }))); setDesc((v) => v || "귀갓길 가로등 아래 밤 장면을 그렸습니다."); setPrice((v) => v || "120000"); }}>예시 그림 쓰기</Button>
              </>
            )}
            <div className={s.fieldset}>
              <label className={s.label} htmlFor="apply-desc">설명<span className={s.hint}>예: 귀갓길 가로등 아래 고양이를 그렸습니다</span></label>
              <textarea id="apply-desc" className={s.textarea} value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <TextField label={goodsMode ? "판매가(원)" : "작품 1점 판매가(원)"} hint={goodsMode ? "예: 9000" : "예: 120000, 팔지 않으면 0"} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
            {goodsMode && (
              <TextField label="만들 수 있는 수량(개)" hint="예: 50" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
            )}
            {priceN > 0 && (
              <p className={look.notice}>한 점 팔리면 {won(split(priceN).artist)}을 받습니다(수수료 10% {won(split(priceN).ops)} 제외).</p>
            )}
          </Section>
        )}

        {step === steps.length - 1 && (
          <Section title={fee ? "참가비를 냅니다" : "참가비를 확인합니다"}>
            <dl className={look.facts}>
              <Row k={`${nextQuarter.label} · ${feeUnit[goodsMode ? "goods" : "exhibit"]}`} v={won(fee)} />
            </dl>
            <p className={look.body}>
              {fee === 0
                ? `예비작가는 첫 참여 분기 참가비가 면제입니다. 다음 분기부터 ${feeUnit.exhibit}에 5만 원을 냅니다.`
                : `${feeUnit[goodsMode ? "goods" : "exhibit"]}에 분기마다 5만 원입니다. 신청하고 오지 않는 일을 막기 위한 참여 약속입니다.`}
            </p>
            {fee > 0 && <Notice icon="정산">{payNote}</Notice>}
            {!goodsMode && <p className={look.notice}>고보판은 서울시가 만들어 전시가 끝나면 작가에게 드립니다.</p>}
          </Section>
        )}

        <div className={s.actions}>
          {step > 0 && <Button mode="tonal" size="large" onClick={() => setStep(step - 1)}>이전</Button>}
          {step < steps.length - 1 ? (
            <Button size="large" full disabled={!canNext} onClick={() => setStep(step + 1)}>다음</Button>
          ) : (
            <Button size="large" full disabled={busy} onClick={submit}>{fee ? `${won(fee)} 내고 접수하기` : "접수하기"}</Button>
          )}
        </div>
        {error && <Notice icon="신청"><b>{error}</b></Notice>}
      </div>
      {summary}
    </div>
  );
}

function Done({ app, artist }: { app: LiveApplication; artist: Artist | null }) {
  const alley = app.alleyId ? alleyById(app.alleyId) : undefined;
  return (
    <div className={`${s.cols} ${s.colsEven}`}>
      <div className={look.stack}>
        <Notice>
          <h2 className={look.h2}>접수했습니다</h2>
          <p>심사는 <span className={s.nowrap}>{nextQuarter.review}</span>에 합니다. 결과는 {artist ? "홈 화면으로" : "입력한 연락처로"} 알려 드립니다.</p>
        </Notice>
      </div>
      <div className={look.stack}>
        <div className={look.card}>
          <dl className={look.facts}>
            {alley && <Row k="골목" v={alley.name} />}
            {app.claimedTrack && <Row k="갈래" v={trackLabel[app.claimedTrack]} />}
            <Row k={app.kind === "goods" ? "상품" : "작품"} v={app.works?.length ? app.works.map((w) => `"${w.title}"`).join(", ") : app.title} />
            <Row k="낸 참가비" v={won(app.fee)} />
            <Row k={app.kind === "goods" ? "판매 시작" : "전시 시작"} v={nextQuarter.start} />
          </dl>
        </div>
        <Button size="large" full href={artist ? baseOf(artist) : "/login"}>{artist ? "홈으로" : "로그인 화면으로"}</Button>
      </div>
    </div>
  );
}
