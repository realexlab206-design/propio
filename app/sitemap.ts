import type { MetadataRoute } from 'next';
import { getChallenges, getProjects } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const [challengesResult, projectsResult] = await Promise.all([getChallenges(), getProjects()]);
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl },
    { url: `${baseUrl}/challenges` },
    { url: `${baseUrl}/projects` },
    { url: `${baseUrl}/leaderboard` },
    { url: `${baseUrl}/login` },
    { url: `${baseUrl}/register` },
  ];
  if (challengesResult.demo || projectsResult.demo) return staticPages;
  return [
    ...staticPages,
    ...challengesResult.data.map((challenge) => ({ url: `${baseUrl}/challenges/${challenge.slug}` })),
    ...projectsResult.data.map((project) => ({ url: `${baseUrl}/projects/${project.slug}` })),
  ];
}
