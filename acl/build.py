"""Rebuild the ACL metadata and comparable topic totals (Python 3.10+, standard library).
From a checkout of yuan-sq.github.io: python acl/build.py [optional_xml_cache]
The three adjacent ML sites provide the frozen comparison bibliographies.
Only metadata is published. ACL Anthology, Association for Computational Linguistics.
https://aclanthology.org/venues/acl/ • https://github.com/acl-org/acl-anthology
"""
from pathlib import Path
from collections import Counter, defaultdict
from urllib.request import urlopen
import hashlib, json, re, sys, unicodedata as ud, xml.etree.ElementTree as ET

root = Path(__file__).resolve().parent
cache = Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'.cache'/'acl-xml'
cache.mkdir(exist_ok=True,parents=True)
ref = '8e306e2ff08893a4cebfe30dda3c6dd77df01612'
rules = [
 ('语言模型','language model|language models|language modeling|language modelling|llm|llms|mllm|mllms|gpt|chatgpt|bert'),
 ('机器翻译','machine translation|translation|translations|translating|nmt|smt|bilingual lexicon|word alignment|parallel corpora|parallel corpus'),
 ('句法与语法','parsing|parser|parsers|parse|syntactic|syntax|treebank|treebanks|grammar|grammars|dependency trees|constituency trees|grammatical|part of speech'),
 ('语义与词义','semantic|semantics|semantically|word sense|polysemy|lexical ambiguity|meaning representation|lexical semantics|srl|propbank|amr'),
 ('多语与跨语言','multilingual|multilingualism|cross lingual|crosslingual|bilingual|low resource|zero resource|under resourced|low resourced|cross language|code switching|code mixed|massively multilingual'),
 ('问答与阅读理解','question answering|reading comprehension|qa|vqa|open domain qa|question generation|questions|text to sql'),
 ('对话系统','dialog|dialogs|dialogue|dialogues|conversation|conversations|conversational|chatbot|chatbots|spoken dialog|turn taking|task oriented dialog'),
 ('摘要生成','summarization|summarisation|summarizing|summarising|summary|summaries|headline generation|summarize'),
 ('检索与增强生成','retrieval|retrieving|retriever|retrievers|rag|information retrieval|reranking|document ranking|passage ranking|text ranking|search engine|dense retrieval'),
 ('实体与关系抽取','entity|entities|ner|relation extraction|relation classification|relations extraction|information extraction|event extraction|event detection|slot filling|openie|entity linking|named entity'),
 ('知识图谱与推理','knowledge graph|knowledge graphs|reasoning|commonsense|common sense|chain of thought|logical inference|knowledge base|knowledge bases|knowledge representation|textual entailment|natural language inference|nli|cot'),
 ('多模态学习','multimodal|multi modal|vision language|text to image|image text|cross modal|crossmodal|audio visual|visual language'),
 ('评测与基准','benchmark|benchmarks|benchmarking|evaluation|evaluating|evaluate|evaluations|datasets|dataset'),
 ('情感与观点','sentiment|sentiments|opinion|opinions|emotion|emotional|emotions|affective|subjectivity|stance detection|sarcasm|irony'),
 ('语音与口语','speech|spoken|phonetic|phonetics|phonology|phonological|acoustic|prosody|prosodic|asr|transcription|audio|pronunciation|text to speech'),
 ('词法与分词','morphology|morphological|inflection|lemmatization|word segmentation|word formation|tokenization|tokenisation|tokenizer|tokenizers|tokenising|segmentation|subword|morpheme|morphemes|word boundary'),
 ('篇章与指代','discourse|coreference|co reference|anaphora|anaphoric|pragmatic|pragmatics|coherence|rhetorical|pronoun|pronouns|referring expressions|deixis'),
 ('语料与标注','corpus|corpora|annotation|annotations|annotating|annotated|annotator|annotators|data collection|crowdsourcing|crowdsourced|lexicon|lexicons|lexical resources|dictionary|dictionaries'),
 ('生成与改写','text generation|language generation|generation of text|paraphrase|paraphrases|paraphrasing|rewriting|simplification|style transfer|story generation|data to text|text editing|controlled generation|nlg'),
 ('提示与微调','prompt|prompts|prompting|prompted|instruction tuning|instruction following|fine tuning|finetuning|fine tuned|in context learning|lora|rlhf|preference optimization|prompt learning|instruction following'),
 ('表征与预训练','representation|representations|embedding|embeddings|pre training|pretraining|pre trained|pretrained|word vector|word vectors|distributional|word2vec|contextualized'),
 ('注意力与架构','attention|transformer|transformers|vit|vision transformers|self attention|architecture search|mamba'),
 ('事实性与幻觉','hallucination|hallucinations|hallucinating|hallucinate|factuality|factual|faithful|faithfulness|unfaithfulness|truthfulness|fact checking|fact verification|misinformation|disinformation|fake news'),
 ('安全与公平','bias|biases|biased|debiasing|fairness|stereotypes|stereotype|hate speech|toxic|toxicity|safety|safe|jailbreak|jailbreaking|harmful|privacy|offensive language|detoxification'),
 ('智能体与工具','agent|agents|agentic|multiagent|tool use|tool learning|tool calling|function calling|tool augmented|web navigation|tool usage'),
 ('医学与生物文本','biomedical|medical|medicine|biology|biological|clinical|healthcare|health|patient|patients|biomedicine|biomedical text|drug|disease|pubmed|health care')
]
topics = [dict(name=name,terms=words.split('|')) for name,words in rules]
for t in topics: t['terms'] = list(dict.fromkeys(t['terms']))
terms = defaultdict(int)
for i,t in enumerate(topics):
    for phrase in t['terms']: terms[phrase] |= 1<<i
max_words=max(len(x.split()) for x in terms)
def classify(title):
    tokens = re.findall('[a-z0-9]+',title.lower())
    mask = 0
    for a in range(len(tokens)):
        for n in range(1, min(max_words,len(tokens)-a)+1):
            mask |= terms.get(' '.join(tokens[a:a+n]),0)
    return mask
def plain(s):
    return ' '.join(ud.normalize('NFC', s).split())
def node(e):
    return plain(''.join(e.itertext())) if e is not None else ''
def xml_for(year):
    prefix = f'P{year%100:02}' if year<2020 else f'{year}.acl'
    filename = prefix+'.xml'
    path = cache/filename
    if not path.exists():
        with urlopen(f'https://raw.githubusercontent.com/acl-org/acl-anthology/{ref}/data/xml/{filename}',timeout=120) as resp:
            data = resp.read()
        ET.fromstring(data)
        path.write_bytes(data)
    tree=ET.parse(path).getroot()
    assert tree.get('id')==prefix
    return tree
def volumes(y):
    if y>=2021:return {'long':'l','short':'s'}
    if y==2020:return {'main':'-'}
    if 2012<=y<=2018:return {'1':'l','2':'s'}
    if y in (1998,2006) or 2008<=y<=2011:return {'1':'-','2':'-'}
    return {'1':'-'}
def url_for(collection,vol,id):
    tag = f'{collection}-{vol}{int(id):03}' if collection.startswith('P') else f'{collection}-{vol}.{id}'
    return 'https://aclanthology.org/'+tag+'/'
def page_count(s):
    a=re.findall(r'\d+',s)
    return 1+int(a[-1])-int(a[0]) if a else 0
def emit(s): return json.dumps(s,ensure_ascii=False,separators=(',',':'))
def shard(prefix,items):
    paths=[];buf=[];size=0
    def write():
        data=('['+','.join(buf)+']').encode()
        name=f'{prefix}-{len(paths)+1}.{hashlib.sha256(data).hexdigest()[:10]}.json'
        (root/name).write_bytes(data);paths.append(name)
    for item in items:
        line=emit(item)
        if size+len(line.encode())>685000:write();size=0;buf=[]
        buf.append(line);size+=len(line.encode())+1
    if buf:write()
    return paths
def stats(records):
    years=defaultdict(list)
    for y,title,_,_,mask in records: years[y].append(mask)
    return [[y,len(ms),[sum(bool(m & (1<<i)) for m in ms) for i in range(len(topics))]] for y,ms in sorted(years.items())]
def build():
    original=0;grouped=defaultdict(list);retracted=[];volumes_used=[]
    for y in range(1979,2027):
        tree=xml_for(y)
        for vol,fmt in volumes(y).items():
            v=tree.find('volume[@id="'+vol+'"]')
            assert v is not None and v.findtext('meta/year')==str(y)
            if fmt!='-':assert ('Long Papers' if fmt=='l' else 'Short Papers') in node(v.find('meta/booktitle'))
            volumes_used.append([y,tree.get('id')+'-'+vol,len(v.findall('paper'))])
            for p in v.findall('paper'):
                original+=1
                url=url_for(tree.get('id'),vol,p.get('id'))
                if p.find('retracted') is not None:retracted.append(url);continue
                title=node(p.find('title'))
                by=[plain(node(a.find('first'))+' '+node(a.find('last'))) for a in p.findall('author')]
                assert title and all(by) and by
                sig=(y,title.casefold(),tuple(n.casefold() for n in by))
                grouped[sig].append((page_count(node(p.find('pages'))),url,title,by,fmt,[a.get('name') for a in p.findall('award')]))
    people=[];lookup={};papers=[];awards={};formats=[];additional={};cum=[];hit=0
    for (y,_,_),values in sorted(grouped.items()):
        values.sort(key=lambda x:-x[0])
        _,url,title,by,fmt,prizes=values[0]
        ids=[]
        for n in by:
            k=n.casefold()
            if k not in lookup:lookup[k]=len(people);people.append(n)
            if lookup[k] not in ids:ids.append(lookup[k])
        idx=len(papers)
        if len(values)>1:additional[idx]=[v[1] for v in values[1:]]
        if prizes:awards[idx]=prizes
        mask=classify(title);hit+=bool(mask)
        papers.append([y,title,ids,url,mask]);formats.append(fmt)
        if not cum or cum[-1][0]!=y:cum.append(None)
        cum[-1]=[y,len(papers),len(people),hit]
    assert len(papers)==len(set(p[3] for p in papers)) and len(cum)==48
    assert original==len(papers)+len(retracted)+sum(map(len,additional.values()))
    manifest=dict(key='acl',name='ACL',first=cum[0][0],last=cum[-1][0],annual=cum,
        authorFiles=shard('names',people),paperFiles=shard('papers',papers),
        formats=''.join(formats),awards=awards,additional=additional,original=original,retracted=retracted,volumes=volumes_used)
    compare=[dict(key='acl',name='ACL',rows=stats(papers))]
    for key in ('icml','iclr','neurips'):
        folder=root.parent/key
        m=json.loads((folder/'manifest.js').read_text().split('=',1)[1].strip().rstrip(';'))
        rows=[];ranges=[]
        for file in m['paperFiles']:
            data=json.loads((folder/file).read_text())
            ranges.append([file,data[0][0],data[-1][0]])
            for r in data:
                if r[0]>=2013:
                    r[4]=classify(r[1]);rows.append(r)
        compare.append(dict(key=key,name=m['name'],rows=stats(rows),ranges=ranges))
    (root/'manifest.js').write_text('window.ML_DATA='+emit(manifest)+';\n')
    (root/'summary.js').write_text('window.ML_SUMMARY='+emit(dict(ref=ref,topics=topics,compare=compare))+';\n')
    print('Total, retracted, merged groups',original,len(retracted),additional)
    print('Years, titles, signatures, coverage',cum[-1],len(volumes_used),'volumes')
    print('Awards',len(awards),sum(map(len,awards.values())),Counter(formats))
    for y,n,counts in compare[0]['rows']:
        if y>=2013:print(y,n,counts)
    for c in compare: print(c['key'],c['rows'][-2 if c['key']=='acl' else -1][:2],c['rows'][-2 if c['key']=='acl' else -1][2][:5])
if __name__=='__main__':build()
