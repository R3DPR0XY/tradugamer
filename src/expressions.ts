// Expressões do dia a dia que o modelo pequeno levava ao pé da letra, mesmo com a dica.
// A frase certa entra no próprio texto: a nativa em inglês e espanhol, e o sentido em português claro nos outros idiomas.
import type { Lang } from "./translator.ts";

/** padrão => português claro ~ inglês ~ espanhol */
const SEND = String.raw`
faz (?:muito |mt |mó )?temp(?:o|ão) que => há muito tempo que ~ it's been a while since ~ hace mucho que
(?:pelas|por tr[áa]s das) costas (?:dos outros|de todo mundo|de geral) => sem a pessoa saber ~ behind everyone's back ~ a espaldas de todos
(?:fala|falar|falando|falam|falou) mal de (?:todo mundo|geral) (?:pelas|por tr[áa]s das) costas => critica as pessoas quando elas não estão perto ~ talks shit behind everyone's back ~ habla mal de todos a sus espaldas
(?:n[ãa]o|n) (?:larga|sai) do meu p[ée] => não para de me incomodar ~ won't leave me alone ~ no me deja en paz
(?:n[ãa]o|n) for[çc]a(?: a barra)?(?=\s*[,.!]|$) => não insiste ~ don't push it ~ no te pases
(?:t[áa]|est[áa]|ficou) for[çc]ando a barra => está insistindo demais ~ pushing it ~ pasándote
§como assim,? (?:voc[êe]|vc) (?:vai|j[áa] vai|t[áa] indo)(?: embora)? => o quê, você já vai embora ~ what do you mean you're leaving ~ cómo que te vas
§como assim(?=\s*[?!]|$) => o que você quer dizer ~ what do you mean ~ cómo así
(?:n[ãa]o|n) (?:é|eh) bem assim => não é exatamente desse jeito ~ it's not quite like that ~ no es tan así
s[óo] falta(?:va)? (?:voc[êe]|vc) aqui => só falta você estar aqui ~ all that's missing is you ~ solo faltas tú aquí
(?:é|eh) gente (?:boa|fina) => é uma pessoa muito legal ~ is really cool ~ es buena gente
(?:para|pare|p[áa]ra) (?:de|com (?:a|essa)) (?:graça|gra[çc]inha|palhaçada|brincadeira) => para de brincar ~ stop messing around ~ déjate de tonterías
deixa? de (?:graça|palhaçada|bobagem|besteira) => para de brincar ~ stop messing around ~ déjate de tonterías
quem v[êe](?: até)? pensa(?: que| q)?(?: você| vc)? [ée] sant[ao] => você finge ser inocente ~ don't act all innocent ~ no te hagas la santa
eu que o diga|nem me fal[ea](?:s)? => eu sei bem como é ~ tell me about it ~ a mí me lo vas a contar
(?:e )?qual (?:é )?(?:a|à) (?:sua|tua)(?=,? (?:afinal|hein|em)|\s*[?]|$) => o que você quer ~ what's your deal ~ de qué vas
(?:t[áa]|est[áa]) rolando (?:alguma coisa|algo) entre (?:voc[êe]s|vcs) => vocês dois têm alguma coisa ~ is there something going on between you two ~ hay algo entre ustedes
(?:t[áa]|est[áa]) rolando (?:alguma coisa|algo) => está acontecendo alguma coisa ~ is something going on ~ está pasando algo
o que (?:t[áa]|est[áa]) rolando(?: a[íi])? => o que está acontecendo ~ what's going on ~ qué está pasando
v[êe] se n[ãa]o some(?: de novo| dnv)? => não desapareça de novo ~ don't disappear on me again ~ no vuelvas a desaparecer
v[êe] se aparece(?: mais)? => aparece mais vezes ~ come around more often ~ aparece más seguido
(?:t[ôo]|estou|tava|estava) morrendo de sono => estou com muito sono ~ i'm so sleepy ~ me muero de sueño
(?:t[ôo]|estou|tava) morrendo de fome => estou com muita fome ~ i'm starving ~ me muero de hambre
(?:t[ôo]|estou|tava) morrendo de rir|morri(?: de rir)?(?= k{2,}|$) => estou rindo muito ~ i'm dying laughing ~ me muero de risa
(?:t[ôo]|estou|tava) morrendo de saudades? => sinto muito a sua falta ~ i miss you like crazy ~ te extraño muchísimo
(?:t[ôo]|estou|tava|fiquei|fico) (?:morrendo de|com|cheio de|cheia de) vergonha(?= de falar) => estou tímido ~ i was too shy ~ me daba vergüenza
(?:t[ôo]|estou|fiquei) (?:morrendo de|com) vergonha => fiquei com vergonha ~ i'm so embarrassed ~ qué vergüenza
ele se acha(?: demais| muito| mesmo)?(?=\s*[.,!?]|$| hein| n[ée]) => ele é muito convencido ~ he's so full of himself ~ se lo tiene muy creído
ela se acha(?: demais| muito| mesmo)?(?=\s*[.,!?]|$| hein| n[ée]) => ela é muito convencida ~ she's so full of herself ~ se lo tiene muy creído
(?:voc[êe]|vc) se acha(?: demais| muito| mesmo)?(?=\s*[.,!?]|$| hein| n[ée]) => você é muito convencido ~ you're so full of yourself ~ te lo tienes muy creído
(?:t[ôo]|estou) com (?:a |uma )?pulga atr[áa]s da orelha => estou desconfiado ~ something feels off to me ~ tengo la mosca detrás de la oreja
(?:t[ôo]|estou) com um p[ée] atr[áa]s => estou desconfiado ~ i don't fully trust it ~ no me fío del todo
(?:n[ãa]o|n|nem) (?:t[ôo]|estou) nem a[íi]|(?:t[ôo]|estou) nem a[íi] => não me importo ~ i don't give a damn ~ me da igual
(?:t[ôo]|estou) s[óo] o p[óo](?: da rabiola)? => estou exausto ~ i'm exhausted ~ estoy muerto de cansancio
se eu soubesse,? (?:eu )?(?:tinha|teria) vindo antes => se eu tivesse sabido, eu teria vindo antes ~ if i'd known, i would've come sooner ~ si lo hubiera sabido, habría venido antes
se eu soubesse,? (?:eu )?(?:tinha|teria) => se eu tivesse sabido, eu teria ~ if i'd known, i would've ~ si lo hubiera sabido, habría
ainda bem que => que bom que ~ i'm so glad ~ menos mal que
tomara que => espero que ~ i hope ~ ojalá
n[ãa]o (?:me )?leva a mal => não se ofenda ~ don't take this the wrong way ~ no te lo tomes a mal
fica à vontade|fica a vontade|fique à vontade => sinta-se em casa ~ make yourself at home ~ ponte cómodo
a casa é (?:sua|toda sua) => a casa é sua ~ my place is your place ~ estás en tu casa
esperando (?:voc[êe]|vc) entrar(?! (?:em|n[ao]|dentro|por)(?!\p{L})) => esperando você ficar online ~ waiting for you to get on ~ esperando a que te conectaras
ca[íi]u? a (?:conex[ãa]o|net|internet)|(?:minha )?(?:net|internet|conex[ãa]o) caiu => perdi a conexão ~ my internet dropped ~ se me cayó el internet
(?:t[áa]|est[áa]) (?:me )?achando que eu sou (?:trouxa|ot[áa]ri[oa]|burr[oa]|idiota) => você acha que eu sou idiota ~ do you think i'm stupid ~ te crees que soy idiota
(?:voc[êe]|vc) (?:t[áa]|est[áa]) me tirando => você está zombando de mim ~ are you messing with me ~ me estás tomando el pelo
(?:t[áa]|est[áa]) (?:me )?(?:tirando|zoando) com a minha cara|(?:t[áa]|est[áa]) (?:de )?(?:zoeira|sacanagem)(?: comigo)? => você está brincando comigo ~ you gotta be kidding me ~ me estás vacilando
j[áa] te chamo => já falo com você ~ i'll message you in a bit ~ ahora te escribo
(?:me )?chama? (?:l[áa] )?no (?:pv|priv|privado|inbox|dm) => me manda mensagem privada ~ dm me ~ escríbeme por privado
(?:vou|vo) ali e j[áa] volto|j[áa] volto|j[áa] j[áa] volto => volto logo ~ i'll be right back ~ ahora vuelvo
me d[áa] um minut(?:o|inho)|me d[áa] um segund(?:o|inho)|pera[íi]|pera a[íi]|espera a[íi]|perai => espera um pouco ~ give me a sec ~ espera un momento
deixa? (?:pra|para) l[áa]|deixa quieto => esquece isso ~ never mind ~ olvídalo
deu ruim => deu errado ~ it went wrong ~ salió mal
deu certo => funcionou ~ it worked out ~ salió bien
(?:dei|deu) (?:bobeira|vacilo)|(?:dei|deu) mole(?! (?:pra|para|p|pro)(?!\p{L})) => foi descuidado ~ messed up ~ la cagó
§j[áa] deu(?=\s*[,.!]|$) => chega ~ that's enough ~ ya basta
(?:t[ôo]|estou) de (?:saco|cheio) cheio|(?:t[ôo]|estou) de saco cheio => estou cansado disso ~ i'm fed up ~ estoy harto
§que saco => que coisa chata ~ this sucks ~ qué fastidio
§que mico => que vergonha ~ how embarrassing ~ qué vergüenza
§que fofo|que fofa|que fofinh[oa] => que fofura ~ that's so cute ~ qué tierno
§que nada|imagina(?=\s*[,.!]|$) => não foi nada ~ don't mention it ~ no es nada
§que isso(?=\s*[,.!]|$) => não exagera ~ oh come on ~ qué va
§fala s[ée]rio => não acredito ~ you can't be serious ~ no me digas
(?:t[áa]|est[áa]) falando s[ée]rio => você está falando sério ~ are you serious ~ hablas en serio
sem querer querendo => fingindo que foi sem querer ~ accidentally on purpose ~ sin querer queriendo
foi sem querer => não foi de propósito ~ it was an accident ~ fue sin querer
(?:foi )?mal a[íi]|foi mal => desculpa ~ my bad ~ perdón
(?:t[áa]|est[áa]) de boa|(?:t[áa]|est[áa]) tranquilo => está tudo bem ~ it's all good ~ todo bien
§(?:de boa|suave|tranquilo)(?=\s*[,.!]|$) => tudo bem ~ no worries ~ tranqui
(?:bora|vamo|vamos) nessa => vamos ~ let's do it ~ vamos
(?:t[ôo]|estou) dentro(?=\s*[,.!]|$) => eu topo ~ count me in ~ me apunto
(?:t[ôo]|estou) fora(?=\s*[,.!]|$) => não quero participar ~ count me out ~ paso
§(?:eu )?topo(?=\s*[,.!]|$) => eu aceito ~ i'm in ~ me apunto
(?:voc[êe]|vc) topa => você aceita ~ are you down ~ te apuntas
(?:n[ãa]o|n) (?:tem|teve)(?: nada)? a ver com|tem nada a ver com => não tem relação com ~ has nothing to do with ~ no tiene nada que ver con
(?:n[ãa]o|n) (?:tem|teve) nada a ver(?! com) => não tem relação ~ has nothing to do with it ~ no tiene nada que ver
nada (?:a ver|haver)(?: isso(?: a[íi])?)?(?! com(?!\p{L})) => isso não tem relação ~ that makes no sense ~ nada que ver
o que (?:isso )?tem a ver => qual é a relação ~ what does that have to do with it ~ qué tiene que ver
(?:t[ôo]|estou) de olho em (?:voc[êe]|vc|ti) => estou te observando ~ i've got my eye on you ~ te tengo en la mira
(?:t[ôo]|estou) a fim de (?:voc[êe]|vc|ti) => gosto de você ~ i'm into you ~ me gustas
(?:t[áa]|est[áa]) a fim de mim => gosta de mim ~ into me ~ le gusto
(?:voc[êe]|vc) (?:t[áa]|est[áa]) a fim => você quer ~ are you up for it ~ te apetece
(?:n[ãa]o|n) (?:t[ôo]|estou) (?:muito )?a fim => não quero ~ i'm not in the mood ~ no tengo ganas
(?:rolou|teve|rola|tem) (?:uma |muita )?qu[íi]mica => houve atração ~ there's chemistry ~ hay química
(?:rolou|teve) (?:um )?clima => houve atração ~ there was a vibe ~ hubo química
(?:sem|cort(?:a|ou) o) clima => perdeu o momento ~ killed the mood ~ cortó el rollo
(?:me |te |nos )?deix(?:a|ou|aram) no v[áa]cuo => não respondeu mais ~ left on read ~ dejó en visto
(?:t[áa]|est[áa]|ficou|fica) (?:me |se )?fazendo de sons[ao]|se faz(?:endo)? de (?:sons[ao]|dese?ntendid[oa]) => fingindo que não entende ~ playing dumb ~ haciéndose el tonto
§(?:n[ãa]o|n) (?:enche|me enche)(?: o saco)?|para de encher(?: o saco)?|vai encher outro => para de me incomodar ~ stop bugging me ~ deja de molestar
vai catar coquinho|vai ver se eu (?:t[ôo]|estou) na esquina|vai pastar => me deixa em paz ~ get lost ~ vete a paseo
(?:n[ãa]o|n) me vem com (?:essa|hist[óo]ria|papo)(?: furada?| torto)? => não me dê desculpas ~ don't give me that ~ no me vengas con cuentos
conversa (?:fiada|mole)|papo furado|hist[óo]ria pra boi dormir => mentira ~ bullshit ~ puro cuento
(?:t[áa]|est[áa]|t[ôo]|estou) por um fio => está quase acabando ~ hanging by a thread ~ pende de un hilo
(?:p[õo]e|coloca|bota) (?:isso )?na cabeça => entenda isso ~ get it through your head ~ métetelo en la cabeza
(?:n[ãa]o|n) (?:esquenta|se preocupa|te preocupa|liga)(?: com isso| n[ãa]o)?(?=\s*[,.!]|$) => não se preocupe ~ don't worry about it ~ no te preocupes
(?:isso )?(?:n[ãa]o|n) (?:é|eh) da sua conta => não te interessa ~ it's none of your business ~ no es asunto tuyo
cuida da (?:sua|tua) vida|vai cuidar da (?:sua|tua) vida => não se meta ~ mind your own business ~ métete en tus asuntos
(?:quem|qm) (?:é )?voc[êe] (?:pensa|acha) que é => quem você pensa que é ~ who do you think you are ~ quién te crees que eres
(?:n[ãa]o|n) (?:t[ôo]|estou) (?:te )?entendendo nada => não entendo nada ~ i have no idea what's going on ~ no entiendo nada
caiu a ficha|a ficha caiu => finalmente entendi ~ it finally hit me ~ por fin caí en cuenta
(?:me )?d[áa] um tempo => me deixa em paz ~ give me a break ~ dame un respiro
(?:t[ôo]|estou) precisando de um tempo|preciso de um tempo => preciso de espaço ~ i need some space ~ necesito un tiempo
(?:a gente|n[óo]s) (?:deu|demos) um tempo => nos separamos por um tempo ~ we're on a break ~ nos dimos un tiempo
§(?:eu )?(?:te )?avisei(?=\s*[,.!]|$) => eu te avisei ~ i told you so ~ te lo dije
§(?:eu )?j[áa] (?:imaginava|sabia)(?=\s*[,.!]|$) => eu já esperava ~ i knew it ~ ya lo sabía
§(?:quem|qm) (?:diria|dera)(?=\s*[,.!]|$) => eu queria muito ~ i wish ~ ojalá
at[ée] que enfim => finalmente ~ finally ~ por fin
antes tarde (?:do )?que nunca => melhor tarde do que nunca ~ better late than never ~ más vale tarde que nunca
(?:t[áa]|est[áa]) na cara(?: que)? => é óbvio que ~ it's obvious ~ está clarísimo
na cara dura|na maior cara de pau => sem vergonha nenhuma ~ shamelessly ~ con todo el descaro
§(?:que|q) cara de pau => que sem vergonha ~ the nerve ~ qué descaro
(?:n[ãa]o|n) (?:vale|valia) a pena => não compensa ~ it's not worth it ~ no vale la pena
(?:vale|valeu) a pena => compensa ~ it's worth it ~ vale la pena
(?:no fim|no final) das contas => no final ~ at the end of the day ~ al fin y al cabo
§de nada(?=\s*[,.!]|$) => não há de quê ~ you're welcome ~ de nada
do nada => de repente ~ out of nowhere ~ de la nada
de vez em quando|de vez enquando => às vezes ~ once in a while ~ de vez en cuando
mais ou menos => mais ou menos ~ kind of ~ más o menos
(?:at[ée] )?que (?:n[ãa]o|n) (?:é|eh) m[áa] ideia => é uma boa ideia ~ not a bad idea ~ no es mala idea
(?:n[ãa]o|n) (?:vejo|vejo mais) a hora de => estou ansioso para ~ i can't wait to ~ no veo la hora de
(?:n[ãa]o|n) (?:t[ôo]|estou) (?:me )?aguentando(?: mais)? => não aguento mais ~ i can't take it anymore ~ ya no aguanto más
(?:voc[êe]|vc) (?:me )?(?:deixa|deixou) sem graça => você me deixa tímido ~ you're making me blush ~ me pones rojo
(?:voc[êe]|vc) me tira do s[ée]rio => você me irrita ~ you drive me crazy ~ me sacas de quicio
(?:voc[êe]|vc) manja(?: muito| mt| demais)? => você sabe muito ~ you really know your stuff ~ sabes un montón
(?:voc[êe]|vc) (?:mandou|manda) (?:muito |mt )?bem => você foi ótimo ~ you nailed it ~ lo hiciste genial
(?:eu )?(?:dou|dei) (?:um|meu) jeito => eu resolvo ~ i'll figure it out ~ yo me las arreglo
fazer o qu[êe](?=\s*[,.!?]|$)|fazer oq => não tem o que fazer ~ oh well, what can you do ~ qué se le va a hacer
tanto faz => para mim é igual ~ i don't mind either way ~ me da igual
(?:voc[êe]|vc) que sabe|voc[êe] quem sabe => você decide ~ it's up to you ~ tú decides
fica a dica => é um conselho ~ just saying ~ ahí te lo dejo
(?:t[ôo]|estou) na seca => faz tempo que não transo ~ i haven't gotten laid in ages ~ llevo tiempo sin follar
(?:t[ôo]|estou) na bad => estou triste ~ i'm feeling down ~ estoy de bajón
(?:t[ôo]|estou) de ressaca => estou de ressaca ~ i'm hungover ~ tengo resaca
(?:t[ôo]|estou) de tpm => estou de tpm ~ i'm pmsing ~ estoy con el síndrome premenstrual
§(?:me |te )?(?:poupe|poupa)(?:-me)?(?=\s*[,.!]|$) => me deixa em paz ~ spare me ~ ahórratelo
(?:isso|essa) (?:é|foi) (?:golpe|jogo) baixo => isso foi injusto ~ that's a low blow ~ eso es jugar sucio
(?:t[áa]|est[áa]) (?:me )?devendo => você me deve ~ you owe me ~ me debes una
(?:pode )?deixar? comigo => eu cuido disso ~ leave it to me ~ déjamelo a mí
(?:voc[êe]|vc) (?:n[ãa]o|n) (?:tem|presta) jeito|(?:voc[êe]|vc) n[ãa]o presta => você é terrível ~ you're the worst ~ no tienes remedio
(?:quer|vai) apostar (?:quanto|quer) => quer apostar ~ wanna bet ~ qué te apuestas
(?:olha|olhe) quem (?:fala|t[áa] falando) => você faz a mesma coisa ~ look who's talking ~ mira quién habla
(?:olha|olhe) quem (?:apareceu|chegou|resolveu aparecer) => que surpresa te ver ~ look who finally showed up ~ mira quién apareció
§quanto tempo(?=\s*[,.!?]|$) => faz muito tempo que não te vejo ~ long time no see ~ cuánto tiempo
(?:por onde|onde) (?:voc[êe]|vc|c[êe]) (?:andou|anda|tava|estava|se meteu) => onde você esteve ~ where have you been ~ dónde te habías metido
(?:c[êe]|voc[êe]|vc) sumiu => você desapareceu ~ haven't seen you in a while ~ andabas perdido
`;

/** padrão => português */
const RECEIVED_EN = String.raw`
(?:omg|oh my god|damn|fuck),? (?:you|u) turn me on(?: so much)?(?! (?:to|by)) => nossa, você me deixa com muito tesão
(?:you|u) turn me on so much => você me deixa com muito tesão
(?:you|u) turn me on(?! (?:to|by)) => você me deixa com tesão
(?:you're|ur|you are|that's|thats|was|were) (?:way )?out of line => passou dos limites
(?:he's|hes|he is|she's|shes|she is) full of (?:it|shit|crap) => só fala mentira
(?:you're|ur|you are) (?:so )?full of (?:it|shit|crap) => você só fala mentira
(?:he's|hes|he is|she's|shes|she is) (?:so )?full of (?:himself|herself) => se acha demais
(?:you're|ur|you are) (?:so )?full of (?:yourself|urself) => você se acha demais
(?:don't|dont) be a stranger => vê se não some
(?:hits|hit) different => tem outro sabor
(?:i )?(?:can't|cant) put my finger on it => não sei explicar o que é
(?:are |r )?(?:you|u) hitting on me => você tá dando em cima de mim
(?:he's|hes|he is|she's|shes|she is) hitting on (?:you|u) => tá dando em cima de você
(?:you're|ur|you are) (?:a )?sight for sore eyes => que alegria te ver
(?:stood|standing) me up => me deu um bolo
(?:wanna|want to) get out of here => quer sair daqui comigo
get out of here(?=\s*[!]|$) => fala sério
mind (?:your|ur) (?:own )?(?:business|biz) => cuida da sua vida
i owe (?:you|u)(?: one)?(?=\s*[,.!]|$) => te devo uma
(?:i'm|im|i am) (?:kinda |kind of |sorta |already |actually )?taken => eu já tenho alguém
(?:is|r|are) (?:you|u) taken|(?:you|u) taken\? => você já tem alguém?
wish (?:you|u) were here(?: irl| in real life)? => queria que você estivesse aqui de verdade
(?:you|u) clean up (?:nice|nicely|well) => você fica um arraso quando se arruma
stay(?:ing)? in tonight => ficar em casa hoje à noite
i take it (?:that )?(?:you're|ur|you are) => imagino que você seja
(?:has|have|had|got) a (?:huge |big |little )?crush on (?:you|u) => gosta de você
i have a (?:huge |big |little )?crush on (?:you|u)|i(?:'m| am) crushing on (?:you|u) => eu gosto de você
(?:that's|thats|it's|its|that is) (?:a |such a |a huge )?turn off => isso corta o clima
(?:that's|thats|it's|its|that is) (?:a |such a |a huge )?turn on => isso me dá tesão
i could get used to (?:this|that) => eu me acostumaria fácil com isso
don't get me wrong => não me leva a mal
(?:that|it) came out wrong => não foi isso que eu quis dizer, falei errado
mind if i join(?: (?:you|u|you guys|ya))? => posso me juntar a vocês
(?:i'm|im|i am) down for whatever(?: (?:you|u) want)? => eu topo o que você quiser
(?:can't|cant|doesn't|won't) (?:take|get) (?:a|the) hint => não se toca
(?:ghosted|ghosting) me => sumiu sem me dar explicação
(?:won't|wont) leave me alone => não me deixa em paz
(?:don't|dont) sweat it => relaxa
no strings attached|nsa(?= fun| only|$) => sem compromisso
friends with benefits|fwb => amizade colorida
netflix and chill => ver um filme e "algo mais"
(?:i'm|im) (?:all )?ears => tô ouvindo, pode falar
(?:cat|the cat) got (?:your|ur) tongue => perdeu a língua
(?:you|u) (?:crack|cracked) me up => você me mata de rir
(?:you're|ur|you are) (?:a )?(?:tough|hard) (?:nut|one) to crack => você é difícil de decifrar
(?:play|playing) hard to get => se fazendo de difícil
(?:you're|ur|you are) out of my league => você é muita areia pro meu caminhãozinho
out of (?:your|ur) league => areia demais pro seu caminhãozinho
(?:i'm|im|i am) (?:so )?over (?:it|this) => cansei disso
(?:i'm|im) over (?:him|her) => já superei
get over it => supera isso
get a room => vão pra um motel
(?:it's|its) not my cup of tea|not my cup of tea => não faz meu estilo
(?:not|isn't) my type => não faz meu tipo
(?:it's|its) up to (?:you|u)|(?:your|ur) call => você que sabe
suit (?:yourself|urself) => você que sabe
long story short => resumindo
(?:it's|its) a long story => é uma longa história
speak of the devil => falando nisso, olha quem apareceu
long time no see => quanto tempo
look who(?:'s| is) talking => olha quem fala
(?:you're|ur|you are) one to talk => olha quem fala
(?:tell|telling) me about it(?=\s*[,.!]|$) => nem me fale
§(?:you|u) tell me(?=\s*[,.!]|$) => me diz você
(?:i|we) hit it off|hit it off => nos demos bem logo de cara
(?:make|making|made) out with => beijar
(?:wanna|want to) make out => quer dar uns beijos
(?:he's|hes|he is) a (?:keeper|catch) => ele é pra casar
(?:she's|shes|she is) a (?:keeper|catch) => ela é pra casar
(?:you're|ur|you are) (?:a|quite a|such a) catch => você é um partidão
(?:third wheel|third wheeling) => segurar vela
(?:lead|leading|led) (?:me|him|her) on => dar falsas esperanças
(?:wear|wearing) (?:your|ur) heart on (?:your|ur) sleeve => demonstrar tudo o que sente
(?:i'm|im) (?:just )?(?:pulling|yanking) (?:your|ur) (?:leg|chain) => tô só brincando com você
(?:just )?messing with (?:you|u) => brincando com você
(?:give|cut) me (?:a|some) (?:break|slack) => dá um tempo
cut it out|knock it off => para com isso
§(?:you|u) wish(?=\s*[,.!]|$) => vai sonhando
in (?:your|ur) dreams => vai sonhando
over my dead body => só por cima do meu cadáver
(?:fair enough) => justo
(?:my|the) bad(?=\s*[,.!]|$) => foi mal
no hard feelings => sem ressentimentos
(?:it|that) (?:slipped|slipped my) my mind|slipped my mind => acabei esquecendo
(?:i'm|im) (?:running|gonna be) late => vou me atrasar
(?:i'm|im|i am) (?:beat|wiped|wiped out|dead tired) => tô acabado de cansaço
(?:i'm|im|i am) (?:broke) => tô sem grana
(?:i'm|im|i am) (?:gonna |going to )?(?:hit the (?:hay|sack)|call it a night|turn in|crash) => vou dormir
sleep tight => dorme bem
(?:i'm|im) (?:just )?killing time => tô só matando tempo
(?:hang|hold) (?:on|tight)(?: a (?:sec|min|minute|second))?(?=\s*[,.!]|$) => espera aí
(?:be )?right (?:back|bk)(?=\s*[,.!]|$) => já volto
(?:what's|whats) (?:cookin|cooking|good|cracking) => e aí, qual a boa
(?:what's|whats) the catch => qual é a pegadinha
(?:what's|whats) (?:eating|bugging|gotten into) (?:you|u) => o que deu em você
(?:what's|whats) (?:your|ur) deal => qual é a sua
(?:so )?(?:where|what) (?:are|r) we(?: exactly)?(?=\s*\?) => o que a gente é
(?:you|u) (?:got|have) me there => agora você me pegou
(?:i'm|im) (?:falling|catching feelings) for (?:you|u) => tô me apaixonando por você
(?:catch|catching|caught) feelings => se apegar
(?:you|u) (?:make|made) my day => você alegrou meu dia
(?:i|we) (?:really )?(?:need|have) to talk(?=\s*[,.!]|$) => precisamos conversar
(?:keep|keeping) (?:me|u|you) (?:posted|updated) => me mantém informado
(?:let|lets|let's) (?:just )?play it by ear => a gente vê na hora
(?:rain check|raincheck) => deixar pra outro dia
(?:break a leg) => boa sorte
piece of cake => moleza
(?:once in a blue moon) => raramente
(?:under the weather) => meio doente
(?:i'm|im) (?:head over heels)(?: (?:for|in love with) (?:you|u))? => tô perdidamente apaixonado por você
`;

const compile = (raw: string) =>
  raw.trim().split("\n").map((row) => {
    // "§" marca o que só vale no começo da oração: "de nada" sozinho não é o de "não gosto de nada".
    const opens = row.startsWith("§");
    const line = opens ? row.slice(1) : row;
    const at = line.indexOf(" => ");
    return { pattern: new RegExp(`${opens ? "(?<=^\\s*|[,.!?…\\n]\\s*)" : "(?<![\\p{L}\\p{N}'’])"}(?:${line.slice(0, at)})(?![\\p{L}\\p{N}])`, "giu"), to: line.slice(at + 4).split(" ~ ") };
  });
const SEND_ROWS = compile(SEND);
const RECEIVED_ROWS = compile(RECEIVED_EN);
const COLUMN: Partial<Record<Lang, number>> = { en: 1, es: 2 };

const swap = (text: string, rows: ReturnType<typeof compile>, column: number) => rows.reduce((t, { pattern, to }) => t.replace(pattern, () => to[column]), text);
/** Português com as expressões já resolvidas para o destino. */
export const insertExpressions = (text: string, target: Lang): string => (target === "pt" ? text : swap(text, SEND_ROWS, COLUMN[target] ?? 0));
/** O que chega em inglês, com as expressões já em português. */
export const receivedExpressions = (text: string, from: Lang): string => (from === "en" ? swap(text.replace(/[’`´]/g, "'"), RECEIVED_ROWS, 0) : text);

/** Mensagem feita só de expressões conhecidas: sai pronta, porque o modelo a reescrevia pior. Vazio quando sobra texto. */
export function readyExpression(text: string, from: Lang | "", target: Lang): string {
  const column = from === "pt" ? COLUMN[target] : from === "en" && target === "pt" ? 0 : undefined;
  if (column === undefined) return "";
  const rows = from === "pt" ? SEND_ROWS : RECEIVED_ROWS;
  let found = false;
  const parts = text.replace(/[’`´]/g, "'").split(/([,.!?…\n]+\s*)/u).map((part, i) => {
    if (i % 2 || !part.trim()) return part;
    const clean = part.trim();
    const hit = rows.find(({ pattern }) => ((pattern.lastIndex = 0), pattern.exec(clean)?.[0] === clean));
    if (!hit) return null;
    found = true;
    return hit.to[column];
  });
  return found && !parts.includes(null) ? parts.join("") : "";
}
