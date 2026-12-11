import { createWebHistory, createRouter, type RouteLocationNormalized } from 'vue-router';
import { queryString } from '@metafori/shared';

import ExploreView from '@/views/ExploreView.vue';
import DetailView from '@/views/DetailView.vue';
import DetailMapView from '@/views/DetailMapView.vue';
import DetailGalleryView from '@/views/DetailGalleryView.vue';
import InfoView from '@/views/InfoView.vue';
import LoginView from '@/views/LoginView.vue';
import SignupView from '@/views/SignupView.vue';
import SetupAccountView from '@/views/SetupAccountView.vue';
import ForgotPassword from '@/views/ForgotPassword.vue';
import ResetPassword from '@/views/ResetPassword.vue';
import Error404View from '@/views/Error404View.vue';

const DetailPdfView = () => import('@/views/DetailPdfView.vue');

const routes = [
  {
    name: 'Explore',
    path: '/',
    component: ExploreView,
  },
  {
    name: 'Detail',
    path: '/activities/:id/',
    component: DetailView,
    props: true,
    children: [
      {
        path: '',
        name: 'DetailMap',
        component: DetailMapView,
      },
      {
        path: 'gallery',
        name: 'DetailGallery',
        component: DetailGalleryView,
      },
      {
        path: 'attachments/:attachmentId',
        name: 'DetailPdf',
        component: DetailPdfView,
        props: true,
      },
    ],
  },
  {
    name: 'Info',
    path: '/info',
    component: InfoView,
  },
  {
    name: 'Login',
    path: '/login',
    component: LoginView,
  },
  {
    name: 'Signup',
    path: '/signup',
    component: SignupView,
  },
  {
    name: 'ForgotPassword',
    path: '/forgot-password',
    component: ForgotPassword,
  },
  {
    name: 'ResetPassword',
    path: '/reset-password',
    component: ResetPassword,
    props: (route: RouteLocationNormalized) => ({
      email: queryString(route.query.email),
      token: queryString(route.query.token),
    }),
  },
  {
    name: 'SetupAccount',
    path: '/setup-account',
    component: SetupAccountView,
    props: (route: RouteLocationNormalized) => ({
      email: queryString(route.query.email),
      token: queryString(route.query.token),
    }),
  },
  {
    name: 'Error404',
    path: '/:pathMatch(.*)*',
    component: Error404View,
  },
];

// Explore scroll offset retained independently of history, so any return to Explore restores it
let exploreScrollTop: number | null = null;

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.name === 'Explore' && from.name !== 'Explore' && exploreScrollTop !== null) {
      return { top: exploreScrollTop };
    }
    return { top: 0 };
  },
});

router.beforeEach((to, from) => {
  if (from.name === 'Explore' && to.name !== 'Explore') {
    exploreScrollTop = window.scrollY;
  }
});

export default router;
