import { randomUUID } from 'node:crypto'
import { expect, type APIRequestContext, type Page } from '@playwright/test'

// These tests need the Logistics API on port 8000. Each run registers new companies in its
// database, with made-up names, addresses and passwords.

export type Company = { name: string; country: string; email: string; password: string }

export function inventCompany(name: string, country: string): Company {
  const id = randomUUID().slice(0, 8)
  return { name: `${name} ${id}`, country, email: `e2e-${id}@example.com`, password: randomUUID() }
}

export async function registerCompany(page: Page, company: Company) {
  await page.goto('/register')
  await page.getByLabel('Company name').fill(company.name)
  await page.getByLabel('Company country').selectOption(company.country)
  await page.getByLabel('Email').fill(company.email)
  await page.getByLabel('Password').fill(company.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Find listings' })).toBeVisible()
}

export async function signIn(page: Page, { email, password }: Company) {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Find listings' })).toBeVisible()
}

/** Calls the API as a newly registered company. */
export async function apiCompany(request: APIRequestContext, company: Company) {
  const send = async <T>(path: string, data: object = {}, token?: string): Promise<T> => {
    const response = await request.post(`/api/v1${path}`, {
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    expect(response.ok(), `${path} answered ${response.status()}`).toBe(true)
    return (await response.json()) as T
  }
  await send('/auth/register', {
    company_name: company.name,
    country: company.country,
    email: company.email,
    password: company.password,
  })
  const { access_token } = await send<{ access_token: string }>('/auth/token', {
    email: company.email,
    password: company.password,
  })
  return <T = { id: string }>(path: string, data?: object) => send<T>(path, data, access_token)
}

export const daysAhead = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
