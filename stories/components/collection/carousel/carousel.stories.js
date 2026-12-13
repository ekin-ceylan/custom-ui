import { Carousel, defineComponent } from '../../../../dist/custom-ui.js';
import '../../../../src/styles/carousel.css';
import '../../../assets/styles/carousel-slider.css';

defineComponent('typed-carousel', Carousel);

const products = [
    ['Defter', 'Günlük notlarınız için.'],
    ['Kalem', 'Yazı ve çizim için.'],
    ['Ajanda', 'Haftalık planlarınız için.'],
    ['Silgi', 'Hataları temizlemek için.'],
    ['Cetvel', 'Düzgün çizgiler için.'],
    ['Kalemtıraş', 'Kalemleri açmak için.'],
];

export default {
    title: 'Bileşenler/Liste Bileşenleri/Carousel',
};

export const Default = {
    render: () => {
        const carousel = document.createElement('typed-carousel');
        carousel.className = 'slider';

        for (const [title, description] of products) {
            const card = document.createElement('article');
            card.style.cssText = 'padding: 16px; border: 1px solid #d9dee5; border-radius: 8px; background: #fff;';
            card.innerHTML = `<h3 style="margin: 0 0 8px">${title}</h3><p style="margin: 0">${description}</p>`;
            carousel.append(card);
        }

        return carousel;
    },
};
