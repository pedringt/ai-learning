// DEC-045 (Dec 24): the portfolio and State ask search engines not to list them. The request is a response header,
// not a <meta> tag, so it also covers files a tag cannot: the résumé PDF, images and scripts.
// Free: reads the two vercel.json files and robots.txt. It cannot see what Vercel serves; check a deployed URL with
// `curl -sI <url> | grep -i x-robots-tag`.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

for(const file of ['vercel.json','implementation-context-prototype/vercel.json']){
  const rules=(JSON.parse(read(file)).headers||[]).filter(rule=>rule.source==='/(.*)');
  const values=rules.flatMap(rule=>rule.headers).filter(header=>header.key.toLowerCase()==='x-robots-tag').map(header=>header.value);
  assert.deepStrictEqual(values,['noindex, nofollow'],file+' must send X-Robots-Tag: noindex, nofollow on every path, once');
}

// A crawler that is not allowed to fetch a page never sees the header, and the address can then stay listed with no
// description. robots.txt must keep allowing every path.
const robots=read('robots.txt').split('\n').map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
assert.ok(robots.includes('Allow: /'),'robots.txt must allow crawling so the header can be read');
assert.ok(!robots.some(line=>/^disallow:\s*\S/i.test(line)),'robots.txt must not block any path: '+robots.join(' | '));

console.log('Search engine block tests: both sites send noindex on every path, and robots.txt lets crawlers read it');
