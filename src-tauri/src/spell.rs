//! Corretor ortográfico do Windows: aponta as palavras erradas e sugere trocas.
use serde::Serialize;
use windows::core::{HSTRING, PWSTR};
use windows::Win32::Globalization::{ISpellChecker, ISpellCheckerFactory, SpellCheckerFactory};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_INPROC_SERVER, COINIT_MULTITHREADED,
};

#[derive(Serialize)]
pub struct Misspelling {
    word: String,
    suggestions: Vec<String>,
}

/// `None` quando o Windows não tem corretor para o idioma.
#[tauri::command(async)]
pub fn misspellings(text: String, lang: String) -> Option<Vec<Misspelling>> {
    check(&text, &lang).unwrap_or(None)
}

fn check(text: &str, lang: &str) -> windows::core::Result<Option<Vec<Misspelling>>> {
    unsafe {
        // Já inicializado nesta thread também serve.
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        let factory: ISpellCheckerFactory = CoCreateInstance(&SpellCheckerFactory, None, CLSCTX_INPROC_SERVER)?;
        let tag = HSTRING::from(lang);
        if !factory.IsSupported(&tag)?.as_bool() {
            return Ok(None);
        }
        let checker = factory.CreateSpellChecker(&tag)?;
        // As posições vêm em unidades UTF-16, não em bytes.
        let utf16: Vec<u16> = text.encode_utf16().collect();
        let errors = checker.Check(&HSTRING::from(text))?;
        let mut found = Vec::new();
        loop {
            let mut next = None;
            if errors.Next(&mut next).is_err() {
                break;
            }
            let Some(error) = next else { break };
            let start = error.StartIndex()? as usize;
            let end = start + error.Length()? as usize;
            let Some(slice) = utf16.get(start..end) else { continue };
            let word = String::from_utf16_lossy(slice);
            let suggestions = suggest(&checker, &word)?;
            found.push(Misspelling { word, suggestions });
        }
        Ok(Some(found))
    }
}

unsafe fn suggest(checker: &ISpellChecker, word: &str) -> windows::core::Result<Vec<String>> {
    let list = checker.Suggest(&HSTRING::from(word))?;
    let mut out = Vec::new();
    while out.len() < 6 {
        let mut item = [PWSTR::null()];
        let mut fetched = 0;
        let _ = list.Next(&mut item, Some(&mut fetched));
        if fetched == 0 || item[0].is_null() {
            break;
        }
        out.push(item[0].to_string().unwrap_or_default());
        CoTaskMemFree(Some(item[0].0 as _));
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_typos() {
        let Some(list) = misspellings("😏 vc ta mt lidna hj, quer slair cmg mais trade? isos vestdio onetm comprie srevidor".into(), "pt-BR".into()) else {
            return; // sem corretor de português nesta máquina
        };
        for m in &list {
            println!("{} -> {:?}", m.word, m.suggestions);
        }
        assert!(list.iter().any(|m| m.word == "lidna"));
        for lang in ["en-US", "es-ES", "fr-FR", "it-IT", "de-DE", "ru-RU"] {
            println!("{lang}: {}", misspellings("xx".into(), lang.into()).is_some());
        }
    }
}
