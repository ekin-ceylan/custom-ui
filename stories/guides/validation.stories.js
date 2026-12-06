import { Textbox, Emailbox, NewPasswordbox } from '../utilities/register.js';
import '../assets/styles/text-box.css';

export default {
    title: 'Kılavuzlar/Validasyon Örnekleri',
    tags: ['!dev'],
};

export const Required = {
    render: args => {
        const form = document.createElement('form');
        const field = Textbox(args);
        const submit = document.createElement('button');

        submit.type = 'submit';
        submit.textContent = 'Gönder';
        submit.style.marginTop = '12px';
        form.append(field, submit);
        form.addEventListener('submit', event => event.preventDefault());

        return form;
    },
    args: {
        name: 'fullName',
        label: 'Ad soyad',
        lang: 'tr',
        placeholder: 'Adınızı ve soyadınızı girin',
        required: true,
    },
};

export const Length = {
    render: args => Textbox(args),
    args: {
        name: 'username',
        label: 'Kullanıcı adı',
        lang: 'tr',
        placeholder: '3-20 karakter',
        required: true,
        minlength: 3,
        maxlength: 20,
    },
};

export const Pattern = {
    render: args => Textbox(args),
    args: {
        name: 'code',
        label: 'Ürün kodu',
        lang: 'tr',
        placeholder: 'Örn. AB-1234',
        required: true,
        pattern: '[A-Z]{2}-[0-9]{4}',
    },
};

export const AllowPattern = {
    render: args => Textbox(args),
    args: {
        name: 'pin',
        label: 'PIN',
        lang: 'tr',
        placeholder: '4 rakam',
        required: true,
        allowPattern: '[0-9]',
        pattern: '[0-9]{4}',
        minlength: 4,
        maxlength: 4,
    },
};

export const Email = {
    render: args => Emailbox(args),
    args: {
        name: 'email',
        label: 'E-posta',
        lang: 'tr',
        placeholder: 'ad@example.com',
        required: true,
    },
};

export const PasswordStrength = {
    render: args => NewPasswordbox(args),
    args: {
        name: 'password',
        label: 'Yeni parola',
        lang: 'tr',
        placeholder: 'Bir parola girin',
        required: true,
        minlength: 8,
        minStrength: 3,
    },
};
