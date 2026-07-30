import { describe, expect, it } from 'vitest'
import { basenameWithoutExtension, createProject, duplicatePage, normalizeProject } from './project'

describe('project model', () => {
  it('derives a display name without the final extension', () => {
    expect(basenameWithoutExtension('C:\\Drawings\\My.Design.excalidraw')).toBe('My.Design')
  })

  it('creates and duplicates independent pages', () => {
    const project = createProject()
    project.pages[0].elements.push({ id: 'one' } as any)
    const copy = duplicatePage(project.pages[0])
    expect(copy.id).not.toBe(project.pages[0].id)
    expect(copy.elements).toEqual(project.pages[0].elements)
    copy.elements[0].id = 'changed'
    expect(project.pages[0].elements[0].id).toBe('one')
  })

  it('loads legacy single-page scene data as one project page', () => {
    const legacy = { type:'excalidraw', version:2, source:'test', elements:[{id:'a'}], appState:{zoom:2}, files:{} }
    const project = normalizeProject(legacy as any)
    expect(project.pages).toHaveLength(1)
    expect(project.pages[0].elements[0].id).toBe('a')
    expect(project.pages[0].canvas.zoom).toBe(2)
  })
})