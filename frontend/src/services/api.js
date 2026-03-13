export const API_URL = 'http://localhost:8000/api/generate-videos';
export const BYTEPLUS_API_BASE = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks';

export const submitVideosRequest = async (seedreamKey, seedanceKey, images, aspectRatio, normalize) => {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            seedream_api_key: seedreamKey,
            seedance_api_key: seedanceKey,
            images: images,
            aspect_ratio: aspectRatio,
            normalize: normalize
        })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit video generation request');
    }

    return response.json();
};

export const pollTaskStatus = async (taskId, apiKey) => {
    const response = await fetch(`${BYTEPLUS_API_BASE}/${taskId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to poll task status');
    }

    return response.json();
    return response.json();
};

export const saveVideoToHistory = async (propertyName, fileName, videoUrl) => {
    // Only attempt to save if an actual URL exists
    if (!videoUrl || !videoUrl.startsWith('http')) return;

    try {
        await fetch('http://localhost:8000/api/save-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                property_name: propertyName,
                file_name: fileName,
                video_url: videoUrl
            })
        });
    } catch (err) {
        console.error("Failed to save video to history:", err);
    }
};

export const getPropertyHistory = async () => {
    const response = await fetch('http://localhost:8000/api/properties');
    if (!response.ok) {
        throw new Error('Failed to fetch property history');
    }
    return response.json();
};

export const deleteProperty = async (propertyName) => {
    const response = await fetch(`http://localhost:8000/api/properties/${encodeURIComponent(propertyName)}`, {
        method: 'DELETE'
    });
    if (!response.ok) {
        throw new Error('Failed to delete property');
    }
    return response.json();
};
