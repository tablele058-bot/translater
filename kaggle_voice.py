import subprocess, sys, os, base64, re, importlib

print("Starting...", flush=True)

required_pkgs = ["gradio", "faster-whisper", "transformers", "sentencepiece", "soundfile", "edge-tts", "pydub"]
missing = []
for pkg in required_pkgs:
    try:
        importlib.import_module(pkg.replace("-", "_"))
    except ImportError:
        missing.append(pkg)

if missing:
    print(f"Installing missing packages: {missing}", flush=True)
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q"] + missing)

import gradio as gr
import asyncio
import edge_tts
import tempfile
from faster_whisper import WhisperModel
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import torch
from pydub import AudioSegment

NUM_GPUS = torch.cuda.device_count()
USE_CUDA = False
if NUM_GPUS > 0:
    cap = torch.cuda.get_device_capability(0)
    if cap[0] >= 7:
        USE_CUDA = True
        print(f"GPU 0: sm_{cap[0]}{cap[1]} — compatible", flush=True)
    else:
        print(f"GPU 0: sm_{cap[0]}{cap[1]} — NOT compatible (need sm_70+), falling back to CPU", flush=True)
else:
    print("No GPU detected, using CPU", flush=True)

DEVICE_ASR = "cuda" if USE_CUDA else "cpu"
DEVICE_MT = f"cuda:{min(1, NUM_GPUS-1)}" if USE_CUDA and NUM_GPUS > 1 else ("cuda:0" if USE_CUDA else "cpu")
print(f"GPUs available: {NUM_GPUS} | ASR → {DEVICE_ASR} | MT → {DEVICE_MT}", flush=True)

print("Loading Faster-Whisper small...")
asr_model = WhisperModel("small", device=DEVICE_ASR, device_index=0, compute_type="auto")

print("Loading NLLB-200-Distilled 600M...")
model_name = "facebook/nllb-200-distilled-600M"
tokenizer = AutoTokenizer.from_pretrained(model_name)
if USE_CUDA:
    mt_model = AutoModelForSeq2SeqLM.from_pretrained(model_name).to(DEVICE_MT)
else:
    mt_model = AutoModelForSeq2SeqLM.from_pretrained(model_name, torch_dtype=torch.float32)

NLLB_LANG_MAP = {
    "Acehnese (Arabic)": "ace_Arab", "Acehnese (Latin)": "ace_Latn",
    "Afrikaans": "afr_Latn", "Akan": "aka_Latn", "Albanian": "als_Latn",
    "Amharic": "amh_Ethi",
    "Arabic (Egyptian)": "arz_Arab", "Arabic (Levantine S.)": "apc_Arab",
    "Arabic (Mesopotamian)": "acm_Arab", "Arabic (Moroccan)": "ary_Arab",
    "Arabic (N. Levantine)": "apc_Arab", "Arabic (Najdi)": "ars_Arab",
    "Arabic (S. Levantine)": "apc_Arab", "Arabic (Standard)": "ara_Arab",
    "Arabic (Tunisian)": "aeb_Arab",
    "Armenian": "hye_Armn", "Assamese": "asm_Beng", "Asturian": "ast_Latn",
    "Awadhi": "awa_Deva", "Aymara (Central)": "ayr_Latn",
    "Azerbaijani": "azj_Latn", "Azerbaijani (North)": "azj_Latn",
    "Bambara": "bam_Latn", "Banjar (Arabic)": "bjn_Arab", "Banjar (Latin)": "bjn_Latn",
    "Bashkir": "bak_Cyrl", "Basque": "eus_Latn", "Batak Toba": "bbc_Latn",
    "Belarusian": "bel_Cyrl", "Bengali": "ben_Beng", "Bhojpuri": "bho_Deva",
    "Bodo": "brx_Deva", "Bosnian": "bos_Latn", "Buginese": "bug_Latn",
    "Bulgarian": "bul_Cyrl", "Burmese": "mya_Mymr",
    "Catalan": "cat_Latn", "Cebuano": "ceb_Latn",
    "Central Kanuri (Arabic)": "knc_Arab", "Central Kanuri (Latin)": "knc_Latn",
    "Chechen": "che_Cyrl", "Chhattisgarhi": "hne_Deva",
    "Chinese (Simplified)": "zho_Hans", "Chinese (Traditional)": "zho_Hant",
    "Chuvash": "chv_Cyrl", "Croatian": "hrv_Latn", "Czech": "ces_Latn",
    "Danish": "dan_Latn", "Dhivehi (Maldivian)": "div_Thaa",
    "Dinka (Northeastern)": "dik_Latn", "Dogri": "doi_Deva",
    "Dutch": "nld_Latn",
    "English": "eng_Latn", "Esperanto": "epo_Latn", "Estonian": "est_Latn",
    "Ewe": "ewe_Latn",
    "Faroese": "fao_Latn", "Finnish": "fin_Latn", "Fon": "fon_Latn",
    "French": "fra_Latn",
    "Galician": "glg_Latn", "Georgian": "kat_Geor", "German": "deu_Latn",
    "Greek": "ell_Grek", "Guarani": "gug_Latn", "Gujarati": "guj_Gujr",
    "Haitian Creole": "hat_Latn", "Hausa": "hau_Latn", "Hebrew": "heb_Hebr",
    "Hindi": "hin_Deva", "Hungarian": "hun_Latn",
    "Icelandic": "isl_Latn", "Igbo": "ibo_Latn", "Ilocano": "ilo_Latn",
    "Indonesian": "ind_Latn", "Irish": "gle_Latn", "Italian": "ita_Latn",
    "Japanese": "jpn_Jpan", "Javanese": "jav_Latn",
    "Kabyle": "kab_Latn", "Kannada": "kan_Knda",
    "Kashmiri (Arabic)": "kas_Arab", "Kashmiri (Devanagari)": "kas_Deva",
    "Kazakh": "kaz_Cyrl", "Khmer": "khm_Khmr", "Kinyarwanda": "kin_Latn",
    "Kirundi": "run_Latn", "Konkani": "gom_Deva", "Korean": "kor_Hang",
    "Kurdish (Kurmanji)": "kmr_Latn", "Kurdish (Sorani)": "ckb_Arab",
    "Kyrgyz": "kir_Cyrl",
    "Lao": "lao_Laoo", "Latin": "lat_Latn", "Latvian": "lvs_Latn",
    "Ligurian": "lij_Latn", "Lingala": "lin_Latn", "Lithuanian": "lit_Latn",
    "Luba-Kasai": "lua_Latn", "Luganda": "lug_Latn", "Luxembourgish": "ltz_Latn",
    "Macedonian": "mkd_Cyrl", "Magahi": "mag_Deva", "Maithili": "mai_Deva",
    "Malagasy": "plt_Latn", "Malay": "zsm_Latn", "Malayalam": "mal_Mlym",
    "Maltese": "mlt_Latn", "Manipuri (Meitei)": "mni_Beng", "Marathi": "mar_Deva",
    "Minangkabau (Arabic)": "min_Arab", "Minangkabau (Latin)": "min_Latn",
    "Mongolian (Cyrillic)": "khk_Cyrl", "Mossi": "mos_Latn",
    "Ndebele (South)": "nbl_Latn", "Nepali": "npi_Deva",
    "Northern Sotho": "nso_Latn",
    "Norwegian": "nob_Latn", "Norwegian (Bokmal)": "nob_Latn",
    "Norwegian (Nynorsk)": "nno_Latn", "Nuer": "nus_Latn",
    "Occitan": "oci_Latn", "Odia": "ory_Orya", "Oriya": "ory_Orya",
    "Oromo": "gaz_Latn",
    "Pangasinan": "pag_Latn", "Papiamento (Aruba)": "pap_Latn",
    "Pashto": "pbt_Arab", "Pashto (Southern)": "pbt_Arab",
    "Persian": "pes_Arab", "Polish": "pol_Latn", "Portuguese": "por_Latn",
    "Punjabi": "pan_Guru", "Punjabi (Gurmukhi)": "pan_Guru",
    "Quechua (Ayacucho)": "quy_Latn",
    "Romanian": "ron_Latn", "Russian": "rus_Cyrl",
    "Sanskrit": "san_Deva", "Santali": "sat_Olck", "Sardinian": "srd_Latn",
    "Scottish Gaelic": "gla_Latn", "Serbian": "srp_Cyrl", "Shona": "sna_Latn",
    "Sicilian": "scn_Latn", "Sindhi (Arabic)": "snd_Arab", "Sinhala": "sin_Sinh",
    "Slovak": "slk_Latn", "Slovenian": "slv_Latn", "Somali": "som_Latn",
    "Sotho (Southern)": "sot_Latn", "Spanish": "spa_Latn", "Sundanese": "sun_Latn",
    "Swahili": "swh_Latn", "Swati": "ssw_Latn", "Swedish": "swe_Latn",
    "Tagalog (Filipino)": "tgl_Latn", "Tajik": "tgk_Cyrl", "Tamil": "tam_Taml",
    "Tamasheq (Latin)": "taq_Latn", "Tamasheq (Tifinagh)": "taq_Tfng",
    "Tatar": "tat_Cyrl", "Telugu": "tel_Telu", "Thai": "tha_Thai",
    "Tibetan": "bod_Tibt", "Tigrinya": "tir_Ethi", "Tok Pisin": "tpi_Latn",
    "Tsonga": "tso_Latn", "Tswana": "tsn_Latn", "Turkish": "tur_Latn",
    "Turkmen": "tuk_Latn", "Twi": "twi_Latn",
    "Ukrainian": "ukr_Cyrl", "Urdu": "urd_Arab",
    "Uzbek": "uzn_Latn", "Uzbek (Latin)": "uzn_Latn",
    "Venetian": "vec_Latn", "Venda": "ven_Latn",
    "Vietnamese": "vie_Latn",
    "Waray": "war_Latn", "Welsh": "cym_Latn", "Wolof": "wol_Latn",
    "Xhosa": "xho_Latn",
    "Yoruba": "yor_Latn",
    "Zulu": "zul_Latn",
}

TTS_VOICES = {
    "Spanish": "es-ES-AlvaroNeural", "French": "fr-FR-HenriNeural",
    "German": "de-DE-ConradNeural", "Hindi": "hi-IN-MadhurNeural",
    "Telugu": "te-IN-MohanNeural", "Italian": "it-IT-ElsaNeural",
    "Portuguese": "pt-BR-FranciscaNeural", "Russian": "ru-RU-SvetlanaNeural",
    "Japanese": "ja-JP-NanamiNeural", "Chinese (Simplified)": "zh-CN-XiaoxiaoNeural",
    "Chinese (Traditional)": "zh-CN-XiaoxiaoNeural",
    "Arabic (Standard)": "ar-SA-HamedNeural", "Korean": "ko-KR-SunHiNeural",
    "Turkish": "tr-TR-AhmetNeural", "Dutch": "nl-NL-MaartenNeural",
    "Polish": "pl-PL-MarekNeural", "Swedish": "sv-SE-SofieNeural",
    "Greek": "el-GR-AthinaNeural", "Hebrew": "he-IL-HilaNeural",
    "Thai": "th-TH-PremwadeeNeural", "English": "en-US-AriaNeural",
    "Afrikaans": "af-ZA-WillemNeural",
    "Albanian": "sq-AL-IlirNeural", "Amharic": "am-ET-AmehaNeural",
    "Armenian": "hy-AM-AnahitNeural", "Azerbaijani (North)": "az-AZ-BabekNeural",
    "Bengali": "bn-BD-PradeepNeural", "Bosnian": "bs-BA-VesnaNeural",
    "Bulgarian": "bg-BG-KalinaNeural", "Burmese": "my-MM-NilarNeural",
    "Catalan": "ca-ES-JoanaNeural", "Croatian": "hr-HR-GabrijelaNeural",
    "Czech": "cs-CZ-VlastaNeural", "Danish": "da-DK-ChristelNeural",
    "Estonian": "et-EE-AnuNeural", "Filipino": "fil-PH-AngeloNeural",
    "Finnish": "fi-FI-SelmaNeural", "Galician": "gl-ES-SabelaNeural",
    "Georgian": "ka-GE-EkaNeural", "Gujarati": "gu-IN-DhwaniNeural",
    "Hausa": "ha-NG-AminuNeural", "Hungarian": "hu-HU-NoemiNeural",
    "Icelandic": "is-IS-GudrunNeural", "Indonesian": "id-ID-ArdiNeural",
    "Irish": "ga-IE-OrlaNeural", "Javanese": "jv-ID-SitiNeural",
    "Kannada": "kn-IN-SapnaNeural", "Kazakh": "kk-KZ-AigulNeural",
    "Khmer": "km-KH-PisethNeural", "Korean": "ko-KR-SunHiNeural",
    "Lao": "lo-LA-KeomanyNeural", "Latvian": "lv-LV-EveritaNeural",
    "Lithuanian": "lt-LT-OnaNeural", "Macedonian": "mk-MK-MarijaNeural",
    "Malay": "ms-MY-YasminNeural", "Malayalam": "ml-IN-SobhanaNeural",
    "Maltese": "mt-MT-GraceNeural", "Marathi": "mr-IN-AarohiNeural",
    "Mongolian (Cyrillic)": "mn-MN-YesuiNeural", "Nepali": "ne-NP-HemkalaNeural",
    "Norwegian": "nb-NO-PernilleNeural", "Norwegian (Bokmal)": "nb-NO-PernilleNeural",
    "Norwegian (Nynorsk)": "nn-NO-FinnNeural", "Persian": "fa-IR-DilaraNeural",
    "Romanian": "ro-RO-EmilNeural", "Serbian": "sr-RS-NicholasNeural",
    "Sinhala": "si-LK-SameeraNeural", "Slovak": "sk-SK-ViktoriaNeural",
    "Slovenian": "sl-SI-PetraNeural", "Somali": "so-SO-MuuseNeural",
    "Swahili": "sw-KE-RafikiNeural", "Tamil": "ta-IN-PallaviNeural",
    "Telugu": "te-IN-MohanNeural", "Ukrainian": "uk-UN-OstapNeural",
    "Urdu": "ur-PK-AsadNeural", "Uzbek": "uz-UZ-MadinaNeural",
    "Uzbek (Latin)": "uz-UZ-MadinaNeural",
    "Vietnamese": "vi-VN-HoaiMyNeural", "Welsh": "cy-GB-NiaNeural",
    "Xhosa": "xh-ZA-ThandoNeural", "Zulu": "zu-ZA-ThandoNeural",
}

LANG_CHOICES = sorted(NLLB_LANG_MAP.keys())

print("Building language token ID map...")
LANG_TOKEN_IDS = {}
for nllb_code in set(NLLB_LANG_MAP.values()):
    try:
        tid = tokenizer.convert_tokens_to_ids(nllb_code)
        if tid and tid != tokenizer.unk_token_id:
            LANG_TOKEN_IDS[nllb_code] = tid
    except:
        pass

if not LANG_TOKEN_IDS:
    print("ERROR: No language token IDs loaded, using fallback")
    LANG_TOKEN_IDS["spa_Latn"] = 256027

print(f"Loaded {len(LANG_TOKEN_IDS)} language token IDs")

print("Warming models...")
_ = asr_model.transcribe(torch.zeros(16000, dtype=torch.float32).numpy(), language="en")
inputs = tokenizer("Hello.", return_tensors="pt").to(DEVICE_MT)
first_code = next(iter(LANG_TOKEN_IDS.values()))
_ = mt_model.generate(**inputs, forced_bos_token_id=first_code, max_length=8)
print("Ready.")

async def generate_tts(text, voice, output_path):
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(output_path)
    return output_path

def resolve_audio_path(audio_input):
    if audio_input is None:
        return None
    if isinstance(audio_input, dict):
        return audio_input.get("path") or audio_input.get("name") or str(audio_input)
    if isinstance(audio_input, (list, tuple)):
        return audio_input
    return str(audio_input)

def convert_to_wav(input_path):
    if isinstance(input_path, (list, tuple)):
        return input_path
    if isinstance(input_path, dict):
        input_path = input_path.get("path") or input_path.get("name") or str(input_path)
    s = str(input_path)
    if s.startswith("data:"):
        match = re.match(r"data:audio/.+;base64,(.+)", s)
        if not match:
            raise ValueError("Invalid audio data URL")
        raw = base64.b64decode(match.group(1))
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".webm").name
        with open(tmp, "wb") as f:
            f.write(raw)
        s = tmp
    ext = os.path.splitext(s)[1].lower()
    if ext == ".wav":
        return s
    wav_path = tempfile.NamedTemporaryFile(delete=False, suffix=".wav").name
    audio = AudioSegment.from_file(s)
    audio = audio.set_frame_rate(16000).set_channels(1)
    audio.export(wav_path, format="wav")
    if s.endswith(".webm"):
        try: os.unlink(s)
        except: pass
    return wav_path

def translate_text(text, target_nllb):
    if not text.strip():
        return ""
    tid = LANG_TOKEN_IDS.get(target_nllb)
    if tid is None:
        return f"[Unsupported language code: {target_nllb}]"
    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=512).to(DEVICE_MT)
    with torch.no_grad():
        translated = mt_model.generate(
            **inputs, forced_bos_token_id=tid, max_length=512,
        )
    return tokenizer.batch_decode(translated, skip_special_tokens=True)[0]

def process_voice(audio_path, target_language):
    try:
        ap = resolve_audio_path(audio_path)
        if ap is None:
            return "No audio provided.", "", None

        nllb_code = NLLB_LANG_MAP.get(target_language)
        if nllb_code is None:
            return f"Language '{target_language}' not supported.", "", None

        wav_path = convert_to_wav(ap)
        if isinstance(wav_path, (list, tuple)):
            import soundfile as sf
            sr, data = wav_path[0], wav_path[1]
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".wav").name
            sf.write(tmp, data, sr)
            wav_path = tmp

        segments, _ = asr_model.transcribe(wav_path, beam_size=3, language="en")
        transcription = " ".join([s.text for s in segments]).strip()
        if not transcription:
            return "Could not transcribe audio.", "", None

        translation = translate_text(transcription, nllb_code)

        tts_voice = TTS_VOICES.get(target_language)
        tts_output = None
        if tts_voice:
            tts_path = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3").name
            asyncio.run(generate_tts(translation, tts_voice, tts_path))
            tts_output = tts_path

        return transcription, translation, tts_output
    except Exception as e:
        return f"Error: {str(e)[:200]}", "", None

with gr.Blocks(title="Voice Translator") as demo:
    gr.Markdown("# Voice Translation")
    gr.Markdown("Record or upload audio in English → translates to your chosen language → spoken output")

    with gr.Row():
        with gr.Column():
            audio_input = gr.Audio(sources=["microphone", "upload"], label="Record / Upload")
            lang_dropdown = gr.Dropdown(choices=LANG_CHOICES, value="Spanish", label="Target Language")
            translate_btn = gr.Button("Translate", variant="primary")
        with gr.Column():
            transcription_out = gr.Textbox(label="Transcription")
            translation_out = gr.Textbox(label="Translation")
            audio_output = gr.Audio(label="Translated Speech")

    translate_btn.click(
        fn=process_voice,
        inputs=[audio_input, lang_dropdown],
        outputs=[transcription_out, translation_out, audio_output],
        concurrency_limit=4,
    )

demo.queue(default_concurrency_limit=16)
demo.launch(share=True)
