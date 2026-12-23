# -*- coding: utf-8 -*-
"""TALAŞ jüri sunumu V5 — resmi şablon akışı + güncel ürün içeriği."""
from __future__ import annotations

import re
import shutil
import zipfile
from pathlib import Path

from pptx import Presentation
from pptx.util import Inches, Pt

SRC = Path(r"C:\Users\Emre\Desktop\TALAS_Juri_V4.pptx")
OUT = Path(r"C:\Users\Emre\Desktop\TALAS_Juri_V5_Final_Demo.pptx")
TEMPLATE = Path(r"C:\Users\Emre\Desktop\Yüz Yüze Atölye Jüri Sunumu Şablonu.pptx")

DEMO_DATE = "28 ARALIK 2026"
FOOTER = f"Yapay Zekâ Akademisi · Yüz Yüze Atölye · {DEMO_DATE}"

REPLACEMENTS = [
    ("20 ARALIK 2026", DEMO_DATE),
    ("Yapay Zekâ Akademisi · Yüz Yüze Atölye · 20 Aralık 2026", FOOTER),
    (
        "Mobilya yapmayı yapay zekâ desteğiyle 3B atölyede ve kendi hızında öğren.",
        "Fotoğraftan ölçüye, 3B atölyeden gerçek kesime: marangozluğu yapay zekâ ve oyunlaştırma ile öğreten dijital atölye.",
    ),
    (
        "İlk kitaplığımı kendim yapmak istiyorum. Hangi parçayı önce kesmeliyim? Aletleri güvenle kullanmayı nasıl öğrenirim?",
        "“4. parçayı bitirdim — 5. parçanın açısı ve ölçüsü ne?” Kendi mobilyasını yapanlar parça sırasını, kerf payını ve elindeki makineyle güvenli yöntemi tek yerde bulamıyor.",
    ),
    (
        "Kendi mobilyasını yapan DIY meraklıları",
        "Ev / hobi / marangozhane kullanıcıları, YZ Akademisi katılımcıları ve DIY mobilya meraklıları",
    ),
    (
        "Video izliyor, kursa gidiyor ya da bir ustaya danışıyorlar.",
        "YouTube, PDF plan, WhatsApp ustası — her kaynak farklı ölçü, farklı alet, farklı dil.",
    ),
    (
        "Proje adımlarını farklı kaynaklardan derliyorlar.",
        "3B prova yok; hangi cihazda hangi adım yapılacak sürekli kayboluyor; AI sohbeti atölye bağlamını bilmiyor.",
    ),
    (
        "Kendi hızında, hayal ettiğin ürünü üret.",
        "Kendi hızında, kendi aletlerinle, hayal ettiğin parçayı güvenle üret.",
    ),
    (
        "Deneyimine ve elindeki araçlara göre tasarım önerileri sunacak, sorularını sesli yanıtlayacak.",
        "Canlı atölye bağlamı (adım, parça no, makine) + Gemini; sürekli dinleme, sesli yanıt ve hands-free rehberlik.",
    ),
    (
        "Projene uygun yöntemi kendin bulup her adımı kendi ölçülerine uyarlarsın.",
        "Kerk, gönye, rig ve 108 cihazlı 3B stüdyo olmadan her hata gerçek ahşapta para ve risk demek.",
    ),
]

FEATURES_DONE = """• Mobilya kütüphanesi — adım adım 3B atölye, karikatür/gerçek görünüm, AR
• 100 rig / fikstür kataloğu + segment filtreleri
• 108 marka-nötr cihaz stüdyosu (GTS 254 referans kalite)
• Fotoğraftan Tasarla → ölçü → 3B → editör onayı + TP
• Dijital Usta: sürekli dinleme, atölye bağlamlı Gemini
• Ev / Hobi / Marangozhane ekipman profili + adım bazlı cihaz listesi
• Ustalık puanı, erişilebilirlik merkezi, 6×5 öğrenme disiplini"""

FEATURES_WIP = """Demo parlatma (28.12): canlı demo scripti, deploy
Kalite borcu: tüm cihazlarda GTS seviyesi 3B kinematik + foto gerçekçilik
Bulut: Google giriş senkronu, güvenli Gemini proxy"""

ROADMAP = """Öncelikli yol haritası (Demo sonrası)
• Segment başına 10+ yeni mobilya 3B modeli
• Rig–mobilya çapraz öneri (“bu kesimde RG-012 kullan”)
• Gemini Live / sinirsel TTS ile gerçek atölye sohbeti
• Topluluk vitrini: sunucu tarafı moderasyon + bulut tasarım arşivi
• Neural render: gerçek fotoğraf dokulu katalog görselleri"""

HOW_INPUT = "Fotoğraf, ölçü, ev/hobi/atölye profili, sesli soru"
HOW_AI = "Gemini + canlı atölye snapshot’ı; ölçü/plan üretimi"
HOW_OUTPUT = "3B pafta, maliyet, adım listesi, cihaz kılavuzu"

PLAN_1_TITLE = "Final Demo (28.12)"
PLAN_1_BODY = "Uçtan uca: foto → 3B → sürekli Dijital Usta → GTS + evrensel cihaz → mobilya/rig kütüphanesi"

PLAN_2_TITLE = "İçerik & kalite"
PLAN_2_BODY = "Mobilya/rig genişletme; 108 cihazda foto + animasyon parity; mentor testleri"

PLAN_3_TITLE = "Ürün & ölçek"
PLAN_3_BODY = "Bulut kimlik, proxy, topluluk; OEM marka modülleri (isteğe bağlı)"

TOOLS = "React · Three.js · Gemini API · Google AI Studio · DaVinci Resolve · GitHub"

SPEAKER_NOTES = {
    0: "Kapak — 15 sn.",
    1: "Problem — 45 sn. DIY kullanıcı örneği.",
    2: "Çözüm — 50 sn. AI rolünü net söyle.",
    3: "İlerleme — 90 sn. Canlı demo emreunlenen.com/talas",
    4: "Mimari — 40 sn.",
    5: "Plan + yol haritası — 40 sn.",
    6: "Boş — yedek veya QR.",
    7: "Teşekkür — sorular.",
}


def replace_in_shape(shape, pairs):
    if not shape.has_text_frame:
        return
    for para in shape.text_frame.paragraphs:
        for run in para.runs:
            t = run.text
            if not t:
                continue
            for old, new in pairs:
                if old in t:
                    run.text = t.replace(old, new)


def replace_slide_text(slide, pairs):
    for shape in slide.shapes:
        replace_in_shape(shape, pairs)
        if shape.shape_type == 6:  # GROUP
            try:
                for sub in shape.shapes:
                    replace_in_shape(sub, pairs)
            except Exception:
                pass


SOLUTION_BODY = (
    "Kütüphaneden mobilya veya rig seç; ev/hobi/atölye profiline göre 3B atölyede adım adım ilerle; "
    "Dijital Usta ile parça bazlı sesli rehberlik; fotoğraftan özel tasarım."
)


def rewrite_list_block(slide, heading: str, body: str):
    seen_heading = False
    for shape in slide.shapes:
        if not shape.has_text_frame:
            continue
        t = shape.text_frame.text
        if heading in t:
            seen_heading = True
            continue
        if not seen_heading:
            continue
        if t.strip().startswith("•") or "3B ölçüm" in t or "Bana Öğret" in t or "Mobilya kütüphanesi" in t or "Demo parlatma" in t or "Google ile" in t or "API" in t:
            shape.text_frame.clear()
            shape.text_frame.paragraphs[0].text = body
            return True
    return False


def set_shape_containing(slide, needle: str, new_text: str):
    needle_low = needle.lower()
    for shape in slide.shapes:
        if not shape.has_text_frame:
            continue
        full = "".join(p.text for p in shape.text_frame.paragraphs for p in p.runs)
        if needle_low in full.lower():
            tf = shape.text_frame
            tf.clear()
            p = tf.paragraphs[0]
            p.text = new_text
            return True
    return False


def main():
    # V4 tasarımını koru; metinleri güncelle
    prs = Presentation(str(SRC))

    for slide in prs.slides:
        replace_slide_text(slide, REPLACEMENTS)

    s_solution = prs.slides[2]
    set_shape_containing(s_solution, "Bana Öğret", SOLUTION_BODY)

    s_demo = prs.slides[3]
    rewrite_list_block(s_demo, "ÇALIŞAN ÖZELLİKLER", FEATURES_DONE)
    rewrite_list_block(s_demo, "HENÜZ TAMAMLANMADI", FEATURES_WIP)
    set_shape_containing(s_demo, "3B ölçüm, kesim", "")
    set_shape_containing(s_demo, "Ustalık Defteri", "")

    # How it works slide index 4
    s_how = prs.slides[4]
    set_shape_containing(s_how, "Projen, ölçülerin", HOW_INPUT)
    set_shape_containing(s_how, "Ürün tasarımı", HOW_AI)
    set_shape_containing(s_how, "Projene uygun ölçüler", HOW_OUTPUT)

    # Plan slide index 5
    s_plan = prs.slides[5]
    cards = s_plan.shapes
    # numbered plan cards — replace by partial match
    set_shape_containing(s_plan, "Kişisel atölye", PLAN_1_TITLE)
    set_shape_containing(s_plan, "Dijital Usta", PLAN_2_TITLE)
    set_shape_containing(s_plan, "Atölye deneyimi", PLAN_3_TITLE)
    set_shape_containing(s_plan, "Google ile giriş", PLAN_1_BODY)
    set_shape_containing(s_plan, "API üzerinden", PLAN_2_BODY)
    set_shape_containing(s_plan, "Gerçekçi 3B", PLAN_3_BODY)
    set_shape_containing(s_plan, "Uçtan uca", PLAN_1_BODY)

    # Roadmap slide (index 6)
    s_road = prs.slides[6]
    from pptx.enum.shapes import MSO_SHAPE_TYPE
    for sh in list(s_road.shapes):
        try:
            if sh.shape_type == MSO_SHAPE_TYPE.TEXT_BOX:
                sp = sh.element
                sp.getparent().remove(sp)
        except Exception:
            pass
    left, top, width, height = Inches(0.8), Inches(1.2), Inches(11), Inches(5.2)
    box = s_road.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = ROADMAP
    p.font.size = Pt(18)
    p.font.bold = True

    # Speaker notes
    for i, slide in enumerate(prs.slides):
        if i in SPEAKER_NOTES:
            try:
                notes = slide.notes_slide.notes_text_frame
                if notes is not None:
                    notes.text = SPEAKER_NOTES[i]
            except Exception:
                pass

    prs.save(str(OUT))
    print("Wrote", OUT)

    # Sunum rehberi + konuşmacı notları markdown
    md = Path(r"C:\Users\Emre\Desktop\TALAS_Juri_V5_Konusmaci_Notlari.md")
    md.write_text(
        "# TALAŞ Jüri Sunumu V5 — Konuşmacı notları\n\n"
        f"**Demo Day:** {DEMO_DATE}\n\n"
        "## Akış (5 dk + 2 dk soru)\n"
        "1. Kapak\n2. Problem\n3. Çözüm + YZ\n4. İlerleme + CANLI demo\n5. Nasıl çalışıyor\n6. Plan + yol haritası slaytı\n7. Teşekkür\n\n"
        "## Çalışan özellikler\n" + FEATURES_DONE + "\n\n"
        "## Kısa vadede polish\n" + FEATURES_WIP + "\n\n"
        "## Yol haritası\n" + ROADMAP + "\n",
        encoding="utf-8",
    )
    print("Wrote", md)


if __name__ == "__main__":
    main()