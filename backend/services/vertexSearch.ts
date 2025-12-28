import dotenv from 'dotenv';
dotenv.config();

import { GoogleAuth } from 'google-auth-library';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

export class VertexSearchService {
    private auth: GoogleAuth;
    private projectId: string | undefined;
    private location: string | undefined;
    private engineId: string | undefined;

    constructor() {
        this.projectId = process.env.PROJECT_ID;
        this.location = process.env.LOCATION_SEARCH || 'us'; // Default hardcoded to 'us' as per previous fix
        this.engineId = process.env.VERTEX_ENGINE_ID;
        const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

        if (!this.projectId || !this.engineId) {
            console.error('❌ VertexSearchService: Missing PROJECT_ID or VERTEX_ENGINE_ID in .env');
        }

        if (!keyPath) {
            console.error('❌ VertexSearchService: Brak zmiennej GOOGLE_APPLICATION_CREDENTIALS w .env');
        } else {
            const resolvedPath = path.resolve(process.cwd(), keyPath);
            if (!fs.existsSync(resolvedPath)) {
                console.error(`❌ VertexSearchService: Key file not found at ${resolvedPath}`);
            }
        }

        this.auth = new GoogleAuth({
            keyFile: keyPath,
            scopes: ['https://www.googleapis.com/auth/cloud-platform'],
            // @ts-ignore
            quotaProjectId: this.projectId
        });

        console.log(`🔍 VertexSearchService initialized for project: ${this.projectId}`);
    }

    async search(query: string): Promise<any[]> {
        console.log(`🔍 Executing search for: "${query}" in project ${this.projectId}`);
        try {
            const client = await this.auth.getClient();
            const accessToken = await client.getAccessToken();
            const token = accessToken.token;

            if (!token) throw new Error("Could not get access token");

            // Hardcoding location 'us' and collection 'default_collection' as per standard Vertex Search setup
            const endpoint = `https://us-discoveryengine.googleapis.com/v1beta/projects/${this.projectId}/locations/us/collections/default_collection/engines/${this.engineId}/servingConfigs/default_serving_config:search`;

            const requestBody = {
                query: query,
                pageSize: 5,
                contentSearchSpec: {
                    summarySpec: {
                        summaryResultCount: 5,
                        includeCitations: true,
                        ignoreAdversarialQuery: true,
                        modelSpec: { version: 'stable' }
                    },
                    snippetSpec: { returnSnippet: true }
                }
            };

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Vertex AI Search API Error: ${response.status} ${response.statusText} - ${errorText}`);
            }

            const data: any = await response.json();

            // --- NOWA LOGIKA ZWRACANIA DANYCH ---
            const results = [];

            // 1. Przechwyć Podsumowanie AI (Vertex Summary) - to często gotowa odpowiedź
            if (data.summary && data.summary.summaryText) {
                console.log("💡 Znaleziono Vertex Summary!");
                // console.log(`[VERTEX SUMMARY RAW]: "${data.summary.summaryText}"`); // V28 DEBUG SILENCED
                results.push({
                    title: "✨ AI PODSUMOWANIE (VERTEX)",
                    content: data.summary.summaryText,
                    link: "#summary"
                });
            }

            // 2. Przetwórz Wyniki Dokumentów (Łączenie snippetów)
            if (data.results) {
                const docResults = data.results.map((result: any) => {
                    // Łączymy wszystkie snippety, żeby nie uciąć tabeli z cenami
                    const allSnippets = result.document?.derivedStructData?.snippets
                        ?.map((s: any) => s.snippet)
                        .join("\n ... \n")
                        || result.document?.derivedStructData?.text
                        || "";

                    return {
                        title: result.document?.derivedStructData?.title || "Dokument",
                        content: allSnippets, // Teraz mamy pełniejszy obraz
                        link: result.document?.derivedStructData?.link || ""
                    };
                });
                results.push(...docResults);
            }

            return results;

        } catch (error) {
            console.error('Error in VertexSearchService:', error);
            throw error;
        }
    }
}
