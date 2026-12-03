<script setup lang="ts">
definePageMeta({ layout: 'workspace', middleware: 'admin', key: route => route.path })
const route = useRoute()
</script>

<template><AdminProductStudio :id="String(route.params.id)" /></template>
