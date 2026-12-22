//! Uso: spell <texto> <idioma>. Imprime em JSON o que o corretor do Windows aponta.
#[path = "../src/spell.rs"]
mod spell;

fn main() {
    let mut args = std::env::args().skip(1);
    let (text, lang) = (args.next().unwrap_or_default(), args.next().unwrap_or_default());
    println!("{}", serde_json::to_string(&spell::misspellings(text, lang)).unwrap());
}
