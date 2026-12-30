import {test} from 'node:test'
import assert from 'node:assert/strict'
import {excerpt, latestNote, latestNotes} from '../latest-note.mjs'

const link = 'https://notes.j4ck.xyz/2026/12/11/example.html'
const item = (overrides = {}) => ({url:link, date_published:'2026-12-11T06:58:06Z', ...overrides})

test('renders a short untitled note as text and keeps the canonical post URL', () => {
  const note = latestNote({items:[item({url:link+'?utm=x#reply',content_text:'  Hello\nworld  '})]})
  assert.equal(note.copy,'Hello world')
  assert.equal(note.title,'')
  assert.equal(note.url,link)
  assert.equal(note.date,'11 Dec 2026')
})

test('keeps a long post title and caps a long excerpt without splitting emoji clusters', () => {
  const note = latestNote({items:[item({title:'A longer note',content_text:'A paragraph '.repeat(200)})]})
  assert.equal(note.title,'A longer note')
  assert.ok(note.copy.endsWith('…'))
  assert.ok(note.copy.length <= 321)
  assert.equal(excerpt('👩🏽‍💻✨ AB', 2),'👩🏽‍💻✨…')
})

test('handles photo, audio and video without exposing unapproved thumbnail origins', () => {
  const photo = 'https://eu.uploads.micro.blog/123/2026/photo.jpg'
  const note = latestNote({items:[item({image:photo,attachments:[{mime_type:'video/mp4'}]})]})
  assert.equal(note.media,'Video')
  assert.equal(note.image,photo)
  assert.equal(latestNote({items:[item({attachments:[{mime_type:'audio/mpeg'}]})]}).media,'Audio')
  assert.equal(latestNote({items:[item({image:'https://bad.test/x',attachments:[{mime_type:'image/png',url:'data:image/png,a'}]})]}).image,null)
})

test('rejects unsafe links and finds the newest dated actual Notes post', () => {
  const good = item({content_text:'Latest'})
  const old = item({date_published:'2025-01-01',content_text:'Old'})
  for (const url of ['javascript:alert(1)','https://notes.j4ck.xyz.evil/2026/12/11/example.html','https://notes.j4ck.xyz/', 'https://a@notes.j4ck.xyz/2026/12/11/a']) {
    assert.equal(latestNote({items:[item({url})]}),null)
  }
  assert.equal(latestNote({items:[old,good]}).copy,'Latest')
  assert.equal(latestNote({items:[]}),null)
  assert.equal(latestNote(null),null)
})

test('returns the newest few posts in order', () => {
  const items = ['2026-01-01','2026-01-03','2026-01-02'].map(date => item({date_published:date,content_text:date}))
  assert.deepEqual(latestNotes({items}, undefined, 2).map(n => n.copy),['2026-01-03','2026-01-02'])
  assert.deepEqual(latestNotes({}, undefined, 2),[])
})
