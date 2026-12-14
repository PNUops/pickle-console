import { describe, expect, test } from 'vitest'
import { readCourseGuidance } from './course-guidance'
import fixture from '../test/fixtures/course-guidance.json'
import controllerResponse from '../test/fixtures/course-guidance-controller.json'

describe('course guidance wire', () => {
  test('normalizes omitted contract-nullable fields without inventing connection state', () => {
    const noResource: Record<string, unknown> = { ...fixture.reservations.content[2] }
    delete noResource.resource
    delete noResource.nextAction
    const response = readCourseGuidance({ ...fixture, reservations: { ...fixture.reservations, totalElements: 2, content: [
      { ...fixture.reservations.content[0], nextAction: 'OPEN_RESOURCE', resource: { id: fixture.reservations.content[0].resource?.id, name: '현재 키' } },
      noResource,
    ] } })
    expect(response.reservations.content[0].resource).toMatchObject({ vmStatus: null, llmStatus: null, paidProvisioningState: null })
    expect(response.reservations.content[1]).toMatchObject({ resource: null, nextAction: null, resourceAccessible: false })
  })

  test.each(['resource', 'requestStatus'])('still rejects a missing required or accessible %s', (field) => {
    const row: Record<string, unknown> = { ...fixture.reservations.content[0], nextAction: null }
    delete row[field]
    expect(() => readCourseGuidance({ ...fixture, reservations: { ...fixture.reservations, content: [row] } })).toThrow('형식을 확인하지 못했어요')
  })

  test('accepts the synthetic controller response with explicit resource nulls', () => {
    const data = readCourseGuidance(controllerResponse)
    expect(data).toEqual(controllerResponse)
    expect(data.courses).toHaveLength(2)
    expect(data.reservations).toMatchObject({ page: 0, size: 20, totalElements: 2, totalPages: 1 })
    expect(data.reservations.content[0]).toMatchObject({ type: 'LLM_API_KEY', recipientStatus: 'CREATED', nextAction: 'ISSUE_KEY',
      resource: { vmStatus: null, llmStatus: 'PENDING', paidProvisioningState: 'NOT_CONNECTED' } })
    expect(data.reservations.content[1]).toMatchObject({ type: 'VM', recipientStatus: 'CREATED', nextAction: 'OPEN_RESOURCE',
      resource: { vmStatus: 'CREATING', llmStatus: null, paidProvisioningState: null } })
  })

  test('rejects a VM resource carrying a key connection field', () => {
    const input = structuredClone(fixture)
    input.reservations.content[1].resource!.paidProvisioningState = 'CONNECTED'
    expect(() => readCourseGuidance(input)).toThrow('형식을 확인하지 못했어요')
  })

  test('keeps separate request and recipient states and explicit null fields', () => {
    const result = readCourseGuidance(fixture)
    expect(result.courses).toHaveLength(2)
    expect(result.reservations.content[2]).toMatchObject({ requestStatus: 'SUBMITTED', recipientStatus: 'QUEUED', resource: null, nextAction: null })
    expect(result.reservations.content[0].resource?.paidProvisioningState).toBe('NOT_CONNECTED')
  })

  test('does not retain unknown private payload fields', () => {
    const input = structuredClone(fixture)
    const response = { ...input, email: 'hidden@example.test', requestDetail: { recipients: ['other person'] },
      reservations: { ...input.reservations, content: input.reservations.content.map((row) => ({ ...row, reason: 'hidden raw error', amount: 9 })) } }
    expect(JSON.stringify(readCourseGuidance(response))).not.toMatch(/hidden|other person|amount/)
  })

  test.each([
    { ...fixture, courses: [{ ...fixture.courses[0], kind: 'PERSONAL' }] },
    { ...fixture, courses: [...fixture.courses, fixture.courses[0]] },
    { ...fixture, reservations: { ...fixture.reservations, content: [{ ...fixture.reservations.content[0], workspaceId: '00000000-0000-4000-8000-000000000099' }] } },
    { ...fixture, reservations: { ...fixture.reservations, content: [{ ...fixture.reservations.content[0], resourceAccessible: false }] } },
    { ...fixture, reservations: { ...fixture.reservations, content: [{ ...fixture.reservations.content[0], nextAction: 'CONTACT_SUPPORT' }] } },
    { ...fixture, reservations: { ...fixture.reservations, content: [{ ...fixture.reservations.content[0], resource: { ...fixture.reservations.content[0].resource, llmStatus: 'ACTIVE' } }] } },
    { ...fixture, reservations: { ...fixture.reservations, totalElements: -1 } },
  ])('rejects a malformed or contradictory self-projection %#', (input) => {
    expect(() => readCourseGuidance(input)).toThrow('형식을 확인하지 못했어요')
  })
})
