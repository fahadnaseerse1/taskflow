import { io } from 'socket.io-client'

const API = 'http://localhost:3001'

const call = (path, { method = 'GET', body, token } = {}) =>
  fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json())

const login = async (email) =>
  (await call('/auth/login', { method: 'POST', body: { email, password: 'Password123' } })).accessToken

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const tokens = {
  ali: await login('ali@test.com'),
  sara: await login('sara@test.com'),
  omar: await login('omar@test.com'),
}
const users = await call('/users/assignable', { token: tokens.ali })
const sara = users.find((u) => u.email === 'sara@test.com')
const omar = users.find((u) => u.email === 'omar@test.com')

const log = { ali: [], sara: [], omar: [] }
let leak = false
const sockets = []

for (const [name, token] of Object.entries(tokens)) {
  const socket = io(API, { auth: { token } })
  for (const ev of ['task:created', 'task:updated', 'task:assigned', 'task:deleted']) {
    socket.on(ev, (payload) => {
      log[name].push(ev.replace('task:', ''))
      if (JSON.stringify(payload).includes('passwordHash')) leak = true
    })
  }
  sockets.push(socket)
  await new Promise((resolve) => socket.on('connect', resolve))
}

const ali = tokens.ali
const task = await call('/tasks', { method: 'POST', token: ali, body: { title: 'Privacy check', assignedToId: sara.id } })
await wait(800)
await call(`/tasks/${task.id}`, { method: 'PATCH', token: ali, body: { status: 'IN_PROGRESS' } })
await wait(800)
await call(`/tasks/${task.id}/assign`, { method: 'PATCH', token: ali, body: { userId: omar.id } })
await wait(800)
await call(`/tasks/${task.id}`, { method: 'DELETE', token: ali })
await wait(800)

for (const name of ['ali', 'sara', 'omar']) {
  console.log(name.padEnd(5), log[name].join(', '))
}
console.log('passwordHash leak:', leak ? 'YES' : 'no')

sockets.forEach((s) => s.close())
process.exit(0)