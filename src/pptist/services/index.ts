import axios from './axios';
import fetchRequest from './fetch';

// export const SERVER_URL = 'http://localhost:5000'
export const SERVER_URL =
	import.meta.env.MODE === 'development' ? '/api' : 'https://server.pptist.cn';

interface ImageSearchPayload {
	query: string;
	orientation?: 'landscape' | 'portrait' | 'square' | 'all';
	locale?: 'zh' | 'en';
	order?: 'popular' | 'latest';
	size?: 'large' | 'medium' | 'small';
	image_type?: 'all' | 'photo' | 'illustration' | 'vector';
	page?: number;
	per_page?: number;
}

interface AIWritingPayload {
	content: string;
	command: string;
}

export default {
	getMockData(filename: string): Promise<any> {
		return axios.get(`/pptist-mocks/${filename}.json`);
	},

	searchImage(body: ImageSearchPayload): Promise<any> {
		return axios.post(`${SERVER_URL}/tools/img_search`, body);
	},

	AI_Writing({ content, command }: AIWritingPayload): Promise<any> {
		return fetchRequest(`${SERVER_URL}/tools/ai_writing`, {
			method: 'POST',
			body: JSON.stringify({
				content,
				command,
				stream: true,
			}),
		});
	},
};
