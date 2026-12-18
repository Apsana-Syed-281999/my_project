pipeline {
    agent any
    tools{
        maven 'myMaven'
        nodejs 'myNodeJS'
    }
    stages{
        stage("Chargeway Source Code"){
            steps{
                git branch: 'main', url: 'https://github.com/Apsana-Syed-281999/my_project.git'
            }
        }
        stage("Build and Test"){
            parallel{
                stage("Build and Test - Backend"){
                    steps{
                        dir('backend'){
                            sh 'mvn clean verify'
                        }
                        
                    }
                }
                stage("Build and Test - Frontend"){
                    steps{
                        dir('frontend'){
                            sh 'npm ci'
                            sh 'npm run build'
                        }
                    }
                }
            }
        }
        stage("CQA"){
            parallel{
                stage("CQA - Frontend"){
                    environment{
                        scannerHome = tool 'mySonar'
                    }
                   steps{
                       dir('frontend'){
                           withSonarQubeEnv('mySonar') {
                               sh '''
                                ${scannerHome}/bin/sonar-scanner \
                                -Dsonar.projectKey=Chargeway_Frontend \
                                -Dsonar.sources=. \
                                -Dsonar.qualitygate.wait=true \
                                -Dsonar.qualitygate.timeout=300
                               '''
                           }
                       }
                   }
                }
                stage("CQA - Backend"){
                    environment{
                        token = credentials('token')
                    }
                    steps{
                        dir('backend'){
                             withSonarQubeEnv('mySonar') {
                                sh '''
                                      mvn -B clean verify \
                                      org.sonarsource.scanner.maven:sonar-maven-plugin:sonar \
                                      -Dsonar.projectKey=Chargeway_Backend \
                                      -Dsonar.host.url="http://98.81.145.27:1111" \
                                      -Dsonar.token="$token" \
                                      -Dsonar.qualitygate.wait=true \
                                      -Dsonar.qualitygate.timeout=300
                                '''
                            }
                        }
                    }
                }
                
            }
        }
        stage("OWASP-dependency-Check"){
            steps{
                dependencyCheck additionalArguments: '--scan backend --scan frontend/package.json --scan frontend/package-lock.json --disableYarnAudit --disableNodeAudit', nvdCredentialsId: 'NVD-token', odcInstallation: 'OWASP-dependency-check'
                dependencyCheckPublisher pattern: '**/dependency-check-report.xml'
            }
        }
        stage("Backup of frontend and Backend"){
            parallel{
                stage("booking-service"){
                    steps{
                        script { step([ $class: 'S3BucketPublisher', profileName: 's3-bucket', entries: [[ sourceFile: 'backend/booking-service/target/booking-service.jar', excludedFile: '', bucket: 'apsana.2026/booking-service', selectedRegion: 'us-east-1', storageClass: 'STANDARD', noUploadOnFailure: true, uploadFromSlave: false, flatten: true, gzipFiles: false, keepForever: false, managedArtifacts: false, showDirectlyInBrowser: false, useServerSideEncryption: false ]], dontWaitForConcurrentBuildCompletion: false, consoleLogLevel: 'INFO', pluginFailureResultConstraint: 'FAILURE', dontSetBuildResultOnFailure: false, userMetadata: [] ]) }
                    }
                }
                stage("charging-service"){
                    steps{
                        script { step([ $class: 'S3BucketPublisher', profileName: 's3-bucket', entries: [[ sourceFile: 'backend/charging-service/target/charging-service.jar', excludedFile: '', bucket: 'apsana.2026/charging-service', selectedRegion: 'us-east-1', storageClass: 'STANDARD', noUploadOnFailure: true, uploadFromSlave: false, flatten: true, gzipFiles: false, keepForever: false, managedArtifacts: false, showDirectlyInBrowser: false, useServerSideEncryption: false ]], dontWaitForConcurrentBuildCompletion: false, consoleLogLevel: 'INFO', pluginFailureResultConstraint: 'FAILURE', dontSetBuildResultOnFailure: false, userMetadata: [] ]) }
                    }
                }
                stage("station-service"){
                    steps{
                        script { step([ $class: 'S3BucketPublisher', profileName: 's3-bucket', entries: [[ sourceFile: 'backend/station-service/target/station-service.jar', excludedFile: '', bucket: 'apsana.2026/station-service', selectedRegion: 'us-east-1', storageClass: 'STANDARD', noUploadOnFailure: true, uploadFromSlave: false, flatten: true, gzipFiles: false, keepForever: false, managedArtifacts: false, showDirectlyInBrowser: false, useServerSideEncryption: false ]], dontWaitForConcurrentBuildCompletion: false, consoleLogLevel: 'INFO', pluginFailureResultConstraint: 'FAILURE', dontSetBuildResultOnFailure: false, userMetadata: [] ]) }
                    }
                }
                stage("user-service"){
                    steps{
                        script { step([ $class: 'S3BucketPublisher', profileName: 's3-bucket', entries: [[ sourceFile: 'backend/user-service/target/user-service.jar', excludedFile: '', bucket: 'apsana.2026/user-service', selectedRegion: 'us-east-1', storageClass: 'STANDARD', noUploadOnFailure: true, uploadFromSlave: false, flatten: true, gzipFiles: false, keepForever: false, managedArtifacts: false, showDirectlyInBrowser: false, useServerSideEncryption: false ]], dontWaitForConcurrentBuildCompletion: false, consoleLogLevel: 'INFO', pluginFailureResultConstraint: 'FAILURE', dontSetBuildResultOnFailure: false, userMetadata: [] ]) }
                    }
                }
                stage("Frontend"){
                    steps{
                        script {
                             zip(
                                 dir: 'frontend/dist',
                                 zipFile: "chargeway-frontend-${env.BUILD_NUMBER}.zip",
                                 archive: true
                             )
                         }
                        script { step([ $class: 'S3BucketPublisher', profileName: 's3-bucket', entries: [[ sourceFile: "chargeway-frontend-${env.BUILD_NUMBER}.zip", excludedFile: '', bucket: 'apsana.2026/frontend', selectedRegion: 'us-east-1', storageClass: 'STANDARD', noUploadOnFailure: true, uploadFromSlave: false, flatten: true, gzipFiles: false, keepForever: false, managedArtifacts: false, showDirectlyInBrowser: false, useServerSideEncryption: false ]], dontWaitForConcurrentBuildCompletion: false, consoleLogLevel: 'INFO', pluginFailureResultConstraint: 'FAILURE', dontSetBuildResultOnFailure: false, userMetadata: [] ]) }
                    }
                }
            }
        }
        stage("ECR login"){
            steps{
                sh 'aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 416283805230.dkr.ecr.us-east-1.amazonaws.com'
            }
        }
        stage("Docker Build"){
            steps{
                sh '''
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:mysql -f database/Dockerfile database
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:user -f backend/user-service/Dockerfile backend
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:station -f backend/station-service/Dockerfile backend
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:booking -f backend/booking-service/Dockerfile backend
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:charging -f backend/charging-service/Dockerfile backend
                docker build -t 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:frontend -f frontend/Dockerfile frontend
                '''
            }
        }
        stage("Scan Image"){
            steps{
                sh ''' 
                trivy image --severity HIGH,CRITICAL --exit-code 1 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:mysql
                trivy image --severity HIGH,CRITICAL --exit-code 1  416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:user
                trivy image --severity HIGH,CRITICAL --exit-code 1  416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:station
                trivy image --severity HIGH,CRITICAL --exit-code 1  416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:booking
                trivy image --severity HIGH,CRITICAL --exit-code 1  416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:charging
                trivy image --severity HIGH,CRITICAL --exit-code 1  416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:frontend
                '''
            }
        }    
                
        stage("Docker Image Push"){
            steps{
                sh '''
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:mysql
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:user
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:station
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:booking
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:charging
                docker push 416283805230.dkr.ecr.us-east-1.amazonaws.com/chargeway:frontend
                '''
            }
        }
        
        
    }
}
